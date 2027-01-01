import life from "@/content/life.json";

export type PublicationProps = {
    name: string;
    /** Shown only when there is no summary. */
    description?: string;
    link: string;
    date: string;
    /** Structured fields for the life-so-far page. */
    authors?: string[];
    venue?: string;
    doi?: string;
    summary?: string;
  };
  
  
  export const PUBLICATIONS: PublicationProps[] = life.publications;
