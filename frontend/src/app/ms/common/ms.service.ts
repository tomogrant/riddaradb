import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable, catchError, shareReplay, tap, throwError } from "rxjs";
import { IMs } from "./IMs";
import { IMsRepositoryVm } from "./IMsRepositoryVm";
import { IMsRepositoryDto } from "./IMsRepositoryDto";

@Injectable({
  providedIn: "root",
})
export class MsService {
  private msMain = "/api/ms";
  private msRepoMain = "/api/msrepository";
  private httpClient = inject(HttpClient);
  private msRepos?: Observable<IMsRepositoryDto[]>;
  private mss?: Observable<IMs[]>;

  invalidateCache() {
    this.msRepos = undefined;
    this.mss = undefined;
  }

  //GET MS REPOSITORIES
  getMsRepositories(): Observable<IMsRepositoryDto[]> {
    if (!this.msRepos) {
      this.msRepos = this.httpClient.get<IMsRepositoryDto[]>(`${this.msRepoMain}/getmsrepositories`).pipe(
        tap((data) => console.log("All MS repository data got: " + JSON.stringify(data))),
        catchError((err) => {
          this.invalidateCache();
          return this.errorHandler(err);
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.msRepos;
  }

  //GET MS REPOSITORY BY ID
  getMsRepositoryById(id: number): Observable<IMsRepositoryDto> {
    return this.httpClient.get<IMsRepositoryDto>(`${this.msRepoMain}/getmsrepositorybyid/${id}`).pipe(
      tap((data) => console.log("MS repository got: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //POST MS REPOSITORY
  postMsRepository(repo: IMsRepositoryDto): Observable<IMsRepositoryDto> {
    console.log("Posting repo: " + JSON.stringify(repo));
    return this.httpClient.post<IMsRepositoryDto>(`${this.msRepoMain}/postmsrepository`, repo).pipe(
      tap((data) => console.log("Repo posted: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //PUT MS REPOSITORY
  putMsRepository(repo: IMsRepositoryDto): Observable<IMsRepositoryDto> {
    console.log("Posting repo: " + JSON.stringify(repo));
    return this.httpClient.put<IMsRepositoryDto>(`${this.msRepoMain}/putmsrepository`, repo).pipe(
      tap((data) => console.log("Repo posted: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //DELETE MS REPOSITORY BY ID
  deleteMsRepository(id: number): Observable<null> {
    console.log("request sent: " + `${this.msRepoMain}/deletemsrepository/${id}`);
    return this.httpClient
      .delete<null>(`${this.msRepoMain}/deletemsrepository/${id}`)
      .pipe(catchError(this.errorHandler));
  }

  //GET ALL MS ENTRIES
  getMsEntries(): Observable<IMs[]> {
    if (!this.mss) {
      this.mss = this.httpClient.get<IMs[]>(`${this.msMain}/getmsentries`).pipe(
        tap((data) => console.log("All MS data got: " + JSON.stringify(data))),
        catchError((err) => {
          this.invalidateCache();
          return this.errorHandler(err);
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.mss;
  }

  //GET MS ENTRY BY ID
  getMsEntryById(id: number): Observable<IMs> {
    return this.httpClient.get<IMs>(`${this.msMain}/getmsentrybyid/${id}`).pipe(
      tap((data) => console.log(`MS entry with ID ${id}: ` + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //GET ALL MS ENTRIES
  getMsEntriesByRepoId(id: number): Observable<IMs[]> {
    //Gets an observable of type IMS[]. Can be accessed and subscribed to by other classes to access data.
    return this.httpClient.get<IMs[]>(`${this.msMain}/getmsentriesbyrepoid/${id}`).pipe(
      tap((data) => console.log(`MS data from repo ${id}: ` + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //POST MS
  postMs(ms: IMs): Observable<IMs> {
    console.log("Posting MS: " + JSON.stringify(ms));
    return this.httpClient.post<IMs>(`${this.msMain}/postmsentry`, ms).pipe(
      tap((data) => console.log("MS entry posted: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //PUT MS
  putMs(ms: IMs): Observable<IMs> {
    console.log("Putting MS: " + JSON.stringify(ms));
    return this.httpClient.put<IMs>(`${this.msMain}/putmsentry`, ms).pipe(
      tap((data) => console.log("MS updated: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //DELETE MS BY ID
  deleteMs(id: number): Observable<null> {
    console.log("request sent: " + `${this.msMain}/deletemsentry/${id}`);
    return this.httpClient.delete<null>(`${this.msMain}/deletemsentry/${id}`);
  }

  private errorHandler(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
