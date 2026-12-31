import { SagaDate } from "./SagaDate";

export interface ISagaDetailsDto {
    id: number;
    title: string;
    translatedTitle: string;
    earliestMsDate: SagaDate;
    published: boolean;
}