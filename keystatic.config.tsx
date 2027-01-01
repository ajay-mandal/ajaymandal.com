import { collection, config, fields, singleton, type ContentFormField, type SlugFormField } from "@keystatic/core";
import MarkdownInput from "@/components/keystatic/MarkdownInput";
import { KEYSTATIC_STORAGE } from "@/lib/keystatic";

/**
 * Markdown body, saved exactly as typed. Keystatic's own markdoc/mdx editors rewrite
 * the file on save (tables become Markdoc tags, raw HTML fails to open), and lib/markdown.js
 * renders plain Markdown.
 */
function markdownBody(label: string, description?: string): ContentFormField<string, string, string> {
  const decode = (content: Uint8Array | undefined) => new TextDecoder().decode(content);
  return {
    kind: "form",
    formKind: "content",
    contentExtension: ".md",
    Input: (props) => <MarkdownInput {...props} label={label} description={description} />,
    defaultValue: () => "",
    parse: (_value, { content }) => decode(content),
    serialize: (value) => ({
      value: undefined,
      content: new TextEncoder().encode(value),
      other: new Map(),
      external: new Map(),
    }),
    validate: (value) => value,
    reader: { parse: (_value, { content }) => decode(content) },
  };
}

const fileName = (label: string, description: string) =>
  fields.text({
    label,
    description,
    validation: {
      isRequired: true,
      pattern: { regex: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: "Use lowercase words joined by hyphens" },
    },
  });

/** The file name, which is also the URL. Kept in the file as `slug` too, because the site reads it from there. */
function slugField(urlPrefix: string): SlugFormField<string, string, string, null> {
  return {
    ...fileName("Slug", `The URL: ${urlPrefix}<slug>. Don't change it after publishing, or existing links break.`),
    serializeWithSlug: (value) => ({ slug: value, value }),
  };
}

const requiredText = (label: string, description?: string, multiline = false) =>
  fields.text({ label, description, multiline, validation: { isRequired: true } });

const longText = (label: string, description?: string) => fields.text({ label, description, multiline: true });

const textList = (label: string, description?: string) =>
  fields.array(fields.text({ label: "Item", validation: { isRequired: true } }), {
    label,
    description,
    itemLabel: (props) => props.value,
  });

const paragraphs = (label: string) =>
  fields.array(requiredText("Paragraph", undefined, true), { label, itemLabel: (props) => props.value });

const metaDescription = requiredText("Search description", "The snippet under the page's link in Google. 120 to 155 characters.", true);

const IMAGE_PATH_HELP = "A path such as /images/projects/app.jpg. Add new files under Image uploads.";

const gallery = fields.array(
  fields.object({
    src: requiredText("Image path", IMAGE_PATH_HELP),
    alt: requiredText("Alt text", "Describe what the image shows."),
    caption: fields.text({ label: "Caption" }),
  }),
  { label: "Gallery", itemLabel: (props) => props.fields.caption.value || props.fields.src.value },
);

const yearMonth = (label: string, isRequired: boolean, description?: string) =>
  fields.text({
    label,
    description,
    validation: {
      pattern: {
        regex: isRequired ? /^\d{4}-(0[1-9]|1[0-2])$/ : /^(\d{4}-(0[1-9]|1[0-2]))?$/,
        message: "Use YYYY-MM, e.g. 2025-06",
      },
    },
  });

const fallbackDescription = longText("Long description", "Shown only when Summary is empty.");

export default config({
  storage:
    KEYSTATIC_STORAGE === "github"
      ? { kind: "github", repo: "ajay-mandal/ajaymandal.com" }
      : { kind: "local" },
  ui: {
    brand: { name: "ajaymandal.com" },
    navigation: {
      Pages: ["home", "projectsPage", "life", "about"],
      Content: ["posts", "projects", "uploads"],
      Settings: ["site"],
    },
  },
  singletons: {
    home: singleton({
      label: "Home",
      path: "content/home",
      format: "json",
      previewUrl: "/",
      schema: {
        headline: requiredText("Headline", undefined, true),
        intro: requiredText("Intro", undefined, true),
      },
    }),
    projectsPage: singleton({
      label: "Projects page",
      path: "content/projects-page",
      format: "json",
      previewUrl: "/projects",
      schema: {
        description: metaDescription,
        lede: requiredText("Intro", undefined, true),
        contributionsLede: requiredText("Open source contributions intro", undefined, true),
      },
    }),
    life: singleton({
      label: "Life so far",
      path: "content/life",
      format: "json",
      previewUrl: "/life",
      schema: {
        description: metaDescription,
        lede: requiredText("Intro", undefined, true),
        jobs: fields.array(
          fields.object({
            name: requiredText("Company"),
            url: fields.url({ label: "Company URL" }),
            jobTitle: requiredText("Job title"),
            startDate: yearMonth("Start", true, "YYYY-MM"),
            endDate: yearMonth("End", false, "YYYY-MM. Leave empty for the current job."),
            summary: longText("Summary", "One or two sentences."),
            stack: textList("Stack"),
            description: fallbackDescription,
          }),
          {
            label: "Work",
            description: "Shown in this order; keep the newest first.",
            itemLabel: (props) => `${props.fields.jobTitle.value}, ${props.fields.name.value}`,
          },
        ),
        education: fields.array(
          fields.object({
            name: requiredText("School"),
            url: fields.url({ label: "School URL", validation: { isRequired: true } }),
            degree: fields.text({ label: "Degree" }),
            location: fields.text({ label: "Location" }),
            startDate: requiredText("Start", "Only the year is shown, e.g. Oct 2020."),
            endDate: requiredText("End", "Only the year is shown, e.g. June 2024."),
            CGPA: requiredText("Grade", "e.g. GPA 8.74 / 10.0"),
            summary: longText("Summary"),
            description: fallbackDescription,
          }),
          {
            label: "Education",
            description: "Shown in this order; keep the newest first.",
            itemLabel: (props) => props.fields.name.value,
          },
        ),
        publications: fields.array(
          fields.object({
            name: requiredText("Title"),
            link: fields.url({ label: "Link", validation: { isRequired: true } }),
            date: requiredText("Date", "e.g. AUG 2024"),
            authors: textList("Authors"),
            venue: fields.text({ label: "Venue" }),
            doi: fields.text({ label: "DOI" }),
            summary: longText("Summary"),
            description: fallbackDescription,
          }),
          { label: "Publications", itemLabel: (props) => props.fields.name.value },
        ),
      },
    }),
    about: singleton({
      label: "About",
      path: "content/about",
      format: { contentField: "body" },
      entryLayout: "content",
      previewUrl: "/about",
      schema: {
        description: metaDescription,
        stack: textList("Stack"),
        skills: textList("Skills"),
        now: fields.object(
          {
            text: requiredText("What I'm doing now", undefined, true),
            updated: fields.date({
              label: "Updated",
              description: "Change this whenever the text changes.",
              validation: { isRequired: true },
            }),
          },
          { label: "Now" },
        ),
        body: markdownBody("Page text", "Markdown. Start sections with ## or ###."),
      },
    }),
    site: singleton({
      label: "Site settings",
      path: "content/site",
      format: "json",
      schema: {
        title: requiredText("Site title", "The homepage title in Google and browser tabs."),
        description: metaDescription,
        keywords: textList("Keywords"),
        author: fields.object(
          {
            jobTitle: requiredText("Tagline", "Shown under the logo and on share images."),
            email: requiredText("Email"),
            twitter: requiredText("X handle", "With the @."),
            alumniOf: requiredText("University", "For search engines only."),
            knowsAbout: textList("Topics", "For search engines only."),
          },
          { label: "Author" },
        ),
        social: fields.array(
          fields.object({
            name: requiredText("Name"),
            url: fields.url({ label: "URL", validation: { isRequired: true } }),
          }),
          {
            label: "Social links",
            description: "Footer and About page. The GitHub link also picks whose activity is shown.",
            itemLabel: (props) => props.fields.name.value,
          },
        ),
      },
    }),
  },
  collections: {
    posts: collection({
      label: "Posts",
      path: "blog-posts/*",
      slugField: "slug",
      format: { contentField: "body" },
      entryLayout: "content",
      previewUrl: "/blog/{slug}",
      columns: ["title", "pubDatetime", "draft"],
      schema: {
        title: requiredText("Title", "Under about 45 characters. Lead with the keyword."),
        slug: slugField("/blog/"),
        pubDatetime: fields.datetime({
          label: "Published (UTC)",
          description: "Leave it alone when you edit a published post.",
          // Not { kind: "now" }: that fills in local time, which is then saved as UTC.
          defaultValue: new Date().toISOString().slice(0, 16),
          validation: { isRequired: true },
        }),
        modDatetime: fields.datetime({ label: "Updated (UTC)", description: "Set it after a meaningful update." }),
        draft: fields.checkbox({ label: "Draft", description: "Drafts are saved but not on the site.", defaultValue: true }),
        category: fields.select({
          label: "Category",
          options: [
            { label: "Findings", value: "findings" },
            { label: "Project", value: "project" },
          ],
          defaultValue: "findings",
        }),
        tags: textList("Tags", "3 to 6 lowercase tags."),
        series: fields.text({
          label: "Series",
          description: 'Optional, e.g. "Building Gravix". Posts with the same series are numbered by publish date and listed at /series/<name>.',
        }),
        ogImage: fields.text({ label: "Cover image path", description: `${IMAGE_PATH_HELP} 1200×630.` }),
        description: longText("Search description", "The snippet in Google. 120 to 155 characters."),
        body: markdownBody("Post", "Markdown. Start sections with ##. Keep each paragraph on one line."),
      },
    }),
    projects: collection({
      label: "Projects",
      path: "content/projects/*",
      slugField: "slug",
      format: "json",
      previewUrl: "/projects/{slug}",
      columns: ["name", "year"],
      schema: {
        name: requiredText("Name"),
        slug: slugField("/projects/"),
        platform: fields.text({ label: "Platform", description: 'Small tag next to the name, e.g. "macOS app".' }),
        tagline: requiredText("Tagline", "The first sentence is also the summary on /projects.", true),
        overview: paragraphs("Overview"),
        github: fields.url({ label: "GitHub repository", validation: { isRequired: true } }),
        live: fields.url({ label: "Live URL" }),
        blogLink: fields.text({ label: "Write-up", description: "e.g. /blog/noteme-app" }),
        image: fields.text({ label: "Screenshot path", description: `${IMAGE_PATH_HELP} Also the share image.` }),
        imageAlt: fields.text({ label: "Screenshot alt text" }),
        imageCaption: fields.text({ label: "Screenshot caption" }),
        gallery,
        features: textList("Features"),
        sections: fields.array(
          fields.object({ title: requiredText("Title"), paragraphs: paragraphs("Paragraphs"), gallery }),
          { label: "Extra sections", itemLabel: (props) => props.fields.title.value },
        ),
        download: fields.conditional(
          fields.checkbox({
            label: "Has a download",
            description: "Links the newest GitHub release that has a matching file.",
          }),
          {
            true: fields.object({
              label: requiredText("Button label", "e.g. Download for Mac"),
              extension: requiredText("File extension", "e.g. .dmg"),
              requirements: requiredText("Requirements", "e.g. Apple Silicon (M1 or later)"),
              note: longText("First-launch note"),
            }),
            false: fields.empty(),
          },
        ),
        category: requiredText("Category", "Used on the share image, e.g. DESKTOP APP."),
        year: fields.text({
          label: "Year",
          description: "Projects are sorted by this, newest first.",
          validation: { pattern: { regex: /^\d{4}$/, message: "Use a four-digit year" } },
        }),
        stack: fields.array(requiredText("Item"), {
          label: "Stack",
          itemLabel: (props) => props.value,
          validation: { length: { min: 1 } },
        }),
        metrics: fields.array(fields.object({ value: requiredText("Value"), label: requiredText("Label") }), {
          label: "Highlights",
          itemLabel: (props) => `${props.fields.value.value} ${props.fields.label.value}`,
        }),
      },
    }),
    uploads: collection({
      label: "Image uploads",
      path: "content/uploads/*",
      slugField: "slug",
      format: "json",
      schema: {
        slug: fileName(
          "Name",
          "The image is then at /images/uploads/<name>/file.<extension>. Use that path in posts and pages.",
        ),
        file: fields.image({
          label: "Image",
          directory: "public/images/uploads",
          publicPath: "/images/uploads/",
          validation: { isRequired: true },
        }),
      },
    }),
  },
});
