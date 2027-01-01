import life from "@/content/life.json";

export type JobProps = {
    name: string;
    url?: string;
    jobTitle: string;
    startDate: string;
    /** Left out for the current job. */
    endDate?: string;
    /** Shown only when there is no summary. */
    description?: string;
    /** One or two sentences for the life-so-far timeline. */
    summary?: string;
    stack?: string[];
};


export const JOBS: JobProps[] = life.jobs;
