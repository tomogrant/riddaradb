import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { ISagaResponseDto } from "./ISagaResponseDto";
import { Observable, catchError, shareReplay, tap, throwError } from "rxjs";
import { ISagaRequestDto } from "./ISagaRequestDto";
import { ISagaVersionResponseDto } from "./ISagaVersionResponseDto";
import { ISagaVersionTitleDto } from "./ISagaVersionTitleDto";
import { ISagaTitleDto } from "./ISagaTitleDto";

@Injectable({
  providedIn: "root",
})
export class SagaService {
  private sagasMain = "/api/sagas";
  private sagaVersionsMain = "/api/sagaversions";
  private sagaTitles?: Observable<ISagaTitleDto[]>;
  private sagaVersionTitles?: Observable<ISagaVersionTitleDto[]>;
  private httpClient = inject(HttpClient);

  invalidateCache() {
    this.sagaTitles = undefined;
    this.sagaVersionTitles = undefined;
  }

  //SAGAS

  //CREATE SAGA DTO
  postSaga(saga: ISagaRequestDto): Observable<ISagaResponseDto> {
    console.log("Posting saga: " + JSON.stringify(saga));
    return this.httpClient.post<ISagaResponseDto>(`${this.sagasMain}/postsaga`, saga).pipe(
      tap((data) => console.log("Saga posted: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //READ ALL SAGA VMS
  getSagas(): Observable<ISagaResponseDto[]> {
    //Gets an observable of type ISaga[]. Can be accessed and subscribed to by other classes to access data.
    return this.httpClient.get<ISagaResponseDto[]>(`${this.sagasMain}/getsagas`).pipe(
      tap((data) => console.log("All saga data got: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //READ SAGA VM BY ID
  getSagaById(id: number): Observable<ISagaResponseDto> {
    return this.httpClient.get<ISagaResponseDto>(`${this.sagasMain}/getsagabyid/${id}`).pipe(
      tap((data) => console.log(`Saga with ID ${id}: ` + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  getSagaTitles(): Observable<ISagaTitleDto[]> {
    if (!this.sagaTitles) {
      this.sagaTitles = this.httpClient.get<ISagaTitleDto[]>(`${this.sagasMain}/getsagatitles`).pipe(
        tap((data) => console.log("All saga title data got: " + JSON.stringify(data))),
        catchError((err) => {
          this.invalidateCache();
          return this.errorHandler(err);
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.sagaTitles;
  }

  //UPDATE SAGA DTO
  putSaga(saga: ISagaRequestDto): Observable<ISagaResponseDto> {
    console.log("Updating saga: " + JSON.stringify(saga));
    return this.httpClient.put<ISagaResponseDto>(`${this.sagasMain}/putsaga`, saga).pipe(
      tap((data) => console.log("Saga updated: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //DELETE SAGA BY ID
  deleteSaga(id: number): Observable<null> {
    console.log("request sent: " + `${this.sagasMain}/deletesaga/${id}`);
    return this.httpClient.delete<null>(`${this.sagasMain}/deletesaga/${id}`).pipe(catchError(this.errorHandler));
  }

  //SAGA VERSIONS

  getSagaVersions(): Observable<ISagaVersionResponseDto[]> {
    return this.httpClient.get<ISagaVersionResponseDto[]>(`${this.sagaVersionsMain}/getsagaversions`).pipe(
      tap((data) => console.log("All saga version data got: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //READ SAGA VERSION BY ID
  getSagaVersionById(id: number): Observable<ISagaVersionResponseDto> {
    return this.httpClient.get<ISagaVersionResponseDto>(`${this.sagaVersionsMain}/getsagaversionbyid/${id}`).pipe(
      tap((data) => console.log(`Saga version with ID ${id}: ` + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  getSagaVersionTitles(): Observable<ISagaVersionTitleDto[]> {
    if (!this.sagaVersionTitles) {
      this.sagaVersionTitles = this.httpClient
        .get<ISagaVersionTitleDto[]>(`${this.sagaVersionsMain}/getsagaversiontitles`)
        .pipe(
          tap(data => console.log("All saga version title data got: " + JSON.stringify(data))),
          catchError(err => {
            this.invalidateCache();
            return this.errorHandler(err);
          }),
          shareReplay({bufferSize: 1, refCount: false})
        );
    }

    return this.sagaVersionTitles;
  }

  private errorHandler(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
