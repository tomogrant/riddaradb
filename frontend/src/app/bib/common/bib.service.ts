import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { IBib } from "./IBib";
import { Observable, catchError, shareReplay, tap, throwError } from "rxjs";

@Injectable({
  providedIn: "root",
})
export class BibService {
  private bibMain = "/api/bibentries";
  private httpClient = inject(HttpClient);
  private bibEntries?: Observable<IBib[]>;

  invalidateCache() {
    this.bibEntries = undefined;
  }

  //GET ALL BIB ENTRIES
  getBibEntries(): Observable<IBib[]> {
    if (!this.bibEntries) {
      console.log("LOADING BIB ENTRIES");
      //Gets an observable of type IBib[]. Can be accessed and subscribed to by other classes to access data.
      this.bibEntries = this.httpClient.get<IBib[]>(`${this.bibMain}/getbibentries`).pipe(
        tap(data => console.log("All bib data got: " + JSON.stringify(data))),
        catchError((err) => {
          this.invalidateCache();
          return this.errorHandler(err);
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.bibEntries;
  }

  //GET BIB ENTRY BY ID
  getBibEntryById(id: number): Observable<IBib> {
    return this.httpClient.get<IBib>(`${this.bibMain}/getbibentrybyid/${id}`).pipe(
      tap((data) => console.log(`Bib entry with ID ${id}: ` + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //POST BIB
  postBib(bib: IBib): Observable<IBib> {
    console.log("Posting bib: " + JSON.stringify(bib));
    return this.httpClient.post<IBib>(`${this.bibMain}/postbibentry`, bib).pipe(
      tap((data) => console.log("Bib entry posted: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //PUT BIB
  putBib(bib: IBib): Observable<IBib> {
    console.log("Putting bib: " + JSON.stringify(bib));
    return this.httpClient.put<IBib>(`${this.bibMain}/putbibentry`, bib).pipe(
      tap((data) => console.log("Bib updated: " + JSON.stringify(data))),
      catchError(this.errorHandler),
    );
  }

  //DELETE SAGA VERSION BY ID
  deleteBib(id: number): Observable<null> {
    console.log("request sent: " + `${this.bibMain}/deletebibentry/${id}`);
    return this.httpClient.delete<null>(`${this.bibMain}/deletebibentry/${id}`);
  }

  private errorHandler(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
