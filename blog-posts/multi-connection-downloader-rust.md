---
title: How a Multi-Connection Downloader Works
slug: multi-connection-downloader-rust
pubDatetime: 2027-01-02T10:00:00.000Z
draft: false
category: project
series: "Building Gravix"
tags:
  - rust
  - download-manager
  - concurrency
  - systems-design
  - tauri
ogImage: /images/blog/multi-connection-downloader-rust/cover.png
description: >-
  How my Rust download manager splits a file over 8 connections, writes every
  byte once into one file, and resumes after a crash without corrupting it.
---

![Eight connections, each writing into its own slice of one file](@assets/images/multi-connection-downloader-rust/cover.svg)

A download manager that uses several connections doesn't speed things up by magic. It splits the file into pieces and fetches them at the same time, so a server that slows down each connection can't hold the whole download back. I've been building the engine for [Gravix](/projects/gravix), a download manager for the Mac written in Rust, and this post explains how it works in plain terms.

This was new ground for me. Most of my work is backend APIs and job queues, so a lot of this I learned while porting the engine. Writing it down is how I check that I understand it.

**Source:** [GitHub](https://github.com/ajay-mandal/Gravix) · **Architecture docs:** [docs/architecture](https://github.com/ajay-mandal/Gravix/tree/development/docs/architecture) · **Project page:** [Gravix](/projects/gravix)

## The idea

A file is a long row of bytes. HTTP lets a client ask for just part of it ("send me bytes 1,000 to 1,999"), and most servers say yes. So instead of one connection reading the file from start to finish, Gravix opens up to 8 and gives each one its own stretch of the file. When a server caps the speed of each connection, several connections together can use much more of your bandwidth.

The engine is a Rust port of the downloader in [Xtreme Download Manager (XDM)](https://github.com/subhra74/xdm), an older Java app, and the splitting idea comes from there.

## Step 1: one request to look and start

Before it can split anything, the engine needs to know how big the file is and whether the server accepts partial requests. It asks for the whole file "from byte 0 onwards", and the headers of the reply answer both questions. The data that follows is the start of the file, so that first connection just keeps downloading while the others open, and nothing is fetched twice.

## Step 2: split the biggest piece in half

![Diagram of a segment: bytes on disk up to the written offset, bytes being written up to the reserved offset, and unclaimed bytes up to the end. After a split, a new segment takes the upper half of the unclaimed bytes. Repeated splits give eight ranges.](@assets/images/multi-connection-downloader-rust/segments.svg)

The engine keeps a list of pieces, one per connection. When a connection slot is free, it finds the piece with the most bytes left and cuts what's left in half. The new connection takes the back half; the old one keeps going with less to do.

```rust
fn split_largest(&mut self, min: u64) -> Option<u32> {
    let (pos, rem) = self
        .segments
        .iter()
        .enumerate()
        .filter(|(_, s)| s.active && s.end != UNKNOWN_END)
        .map(|(i, s)| (i, s.end - s.reserved))
        .filter(|&(_, rem)| rem >= min.max(2))
        .max_by_key(|&(_, rem)| rem)?;
    let id = self.next_id;
    self.next_id = self.next_id.wrapping_add(1);
    let old = &mut self.segments[pos];
    let cut = old.end - rem / 2;
    let new = Segment {
        id,
        start: cut,
        end: old.end,
        written: cut,
        reserved: cut,
        active: true,
        fails: 0,
        retry_at: None,
    };
    old.end = cut;
    self.segments.insert(pos + 1, new);
    Some(id)
}
```

Because the biggest piece is always the one that gets split, fast connections end up taking work from slow ones. Pieces under 256 KiB (`min`) aren't split, because a new connection would cost more than it saves.

## Step 3: claim, write, confirm

Several connections write into the same file at once. Each one works in batches: claim the next bytes (`reserve`), write them at that position, then confirm them (`commit`).

```rust
pub(crate) fn reserve(&mut self, id: u32, want: u64) -> Option<(u64, u64)> {
    let s = self.get_mut(id)?;
    let n = want.min(s.end - s.reserved);
    let at = s.reserved;
    s.reserved += n;
    Some((at, n))
}

pub(crate) fn commit(&mut self, id: u32, n: u64) {
    if let Some(s) = self.get_mut(id) {
        s.written = (s.written + n).min(s.reserved);
        if n > 0 {
            s.fails = 0;
        }
    }
}
```

Only confirmed bytes count as downloaded. If a write fails halfway, the claimed bytes are fetched again, so the file can't end up with a hole.

## The loop that runs it all

![Flowchart of the scheduler loop. If every segment is finished, the download is done. Otherwise plan() retries due segments and splits the largest, workers start, and the scheduler waits for the next event: a worker ending, a 250 ms tick, or a pause or cancel. After a worker ends or a tick, the loop goes back to the top.](@assets/images/multi-connection-downloader-rust/scheduler-loop.svg)

One loop runs each download: retry failed pieces, split the biggest one, start connections, then wait for a connection to finish or fail, a pause, or the progress timer.

One connection failing doesn't fail the download. Its piece waits a moment (up to 5 seconds) and is retried or taken over by another connection. The download only gives up when nothing works: 7 failures in a row, or 5 minutes without a new byte. A disk error is the exception and stops it at once.

## One file, no copying

![Two diagrams side by side. XDM writes each segment to a temp file, then assemble() reads every byte and writes it again into the output file. Gravix writes every segment straight into one part file at its own offset, then renames it.](@assets/images/multi-connection-downloader-rust/write-path.svg)

XDM saves each piece to its own temporary file and glues them together at the end, so every byte is written twice and you need room for two copies.

Gravix writes every piece straight into one file, each at its own position. The file is created at full size up front (the Mac only uses disk space as data arrives), and at the end it's just renamed. In the project's local 5 GiB test, it never used more disk than the file's size.

## Surviving a crash

After a crash or power cut, the engine has to know exactly which bytes made it to disk. Every 2 seconds it saves a progress note, in this order:

1. Write down how far each piece has got.
2. Make the operating system flush the file to disk.
3. Save the note from step 1.

Because the note is taken before the flush, it never claims more than what is really on disk. A crash costs at most a couple of seconds of data. In the 5 GiB test, the app was force-killed at 3.13 GB, resumed from 58%, and the finished file matched the original byte for byte. On resume it also checks that the file on the server hasn't changed, so old and new data never get mixed.

## When the server says no

Some servers allow only a couple of connections per address and refuse the rest. Instead of hammering them with retries, Gravix lowers its limit to the number of connections that work. Against a server that allows two, a 4 MiB file took 14 requests this way, against over 100 without it.

## Try it

Gravix is still early: the engine works, and the desktop app is next. The [architecture docs](https://github.com/ajay-mandal/Gravix/tree/development/docs/architecture) cover every part in detail.

- Source code: [GitHub](https://github.com/ajay-mandal/Gravix)
- Project page: [Gravix](/projects/gravix)
- Credit: the segmented engine is ported from [XDM](https://github.com/subhra74/xdm) by Subhra Das Gupta.
