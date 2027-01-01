import life from "@/content/life.json";

export type EducationProps = {
    name: string;
    url: string;
    startDate: string;
    endDate: string;
    /** Shown only when there is no summary. */
    description?: string;
    CGPA: string;
    /** Short fields for the life-so-far timeline. */
    degree?: string;
    location?: string;
    summary?: string;
};


export const EDUCATIONS: EducationProps[] = life.education;
