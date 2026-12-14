import { IMsSaga } from "./IMsSaga";

export interface IMs {
  id: number | null;
  name: string;
  shelfmark: string;
  date: string;
  entryLink?: string;
  description: string;
  msSagaDtos: IMsSaga[];
  msRepositoryId: number;
}
