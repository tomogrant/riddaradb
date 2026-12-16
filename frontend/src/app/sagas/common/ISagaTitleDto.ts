import { SagaDate } from "./SagaDate";

export interface ISagaTitleDto {
  id: number;
  title: string;
  translatedTitle: string;
  earliestMsDate: SagaDate;
  published: boolean;
}
