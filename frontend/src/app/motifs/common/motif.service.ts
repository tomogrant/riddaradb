import { Injectable, inject } from "@angular/core";
import { Observable, catchError, throwError, tap, shareReplay } from "rxjs";
import { IMotif } from "./IMotif";
import { HttpClient, HttpErrorResponse, HttpParams } from "@angular/common/http";
import { IMotifSearchResult } from "./IMotifSearchResult";

@Injectable({
  providedIn: "root",
})
export class MotifService {
  private httpClient = inject(HttpClient);
  private rootMotifs?: Observable<IMotif[]>;
  private motifMain = "/api/motifs";

  get motifCacheValid(): boolean {
    return this.rootMotifs !== undefined;
  }

  invalidateCache(){
    this.rootMotifs = undefined;
  }

  //CREATE MOTIF
  postMotif(motif: IMotif): Observable<IMotif> {
    return this.httpClient.post<IMotif>(`${this.motifMain}/postmotif`, motif).pipe(
      tap((motif) => console.log("Motif posted: " + JSON.stringify(motif))),
      catchError(this.errorHandler),
    );
  }

  //READ ALL MOTIFS
  getAllMotifs(): Observable<IMotif[]> {
    return this.httpClient.get<IMotif[]>(`${this.motifMain}/getmotifs`).pipe(
      tap((motifs) => console.log("Motif posted: " + JSON.stringify(motifs))),
      catchError(this.errorHandler),
    );
  }

  getMotifsByIds(ids: number[]): Observable<IMotif[]> {
    const params = new HttpParams().set("id", ids.join(","));

    return this.httpClient
      .get<IMotif[]>(`${this.motifMain}/getmotifsbyids`, { params })
      .pipe(catchError(this.errorHandler));
  }

  //READ ROOT MOTIFS
  getRootMotifs(): Observable<IMotif[]> {
    if (!this.rootMotifs) {
      this.rootMotifs = this.httpClient.get<IMotif[]>(`${this.motifMain}/getrootmotifs`).pipe(
        tap((motifs) => console.log("Root motifs returned: " + JSON.stringify(motifs))),
        catchError((err) => {
          this.invalidateCache();
          return this.errorHandler(err);
        }),
        shareReplay({bufferSize: 1, refCount: false})
      );
    }
    return this.rootMotifs;
  }

  //READ CHILD MOTIFS
  getChildren(id: number): Observable<IMotif[]> {
    return this.httpClient.get<IMotif[]>(`${this.motifMain}/getchildmotifsbyid/${id}`).pipe(
      tap((motifs) => console.log("Child motifs of ID " + id + ": " + JSON.stringify(motifs))),
      catchError(this.errorHandler),
    );
  }

  //SEARCH MOTIFS
  searchMotifs(searchTerm: string): Observable<IMotifSearchResult[]> {
    return this.httpClient.get<IMotifSearchResult[]>(`${this.motifMain}/searchmotifs/${searchTerm}`).pipe(
      tap((results) => console.log("Search results: " + JSON.stringify(results))),
      catchError(this.errorHandler),
    );
  }

  //SEARCH MOTIFS
  searchMotifsExactMatch(searchTerm: string): Observable<IMotifSearchResult[]> {
    return this.httpClient.get<IMotifSearchResult[]>(`${this.motifMain}/searchmotifsexact/${searchTerm}`).pipe(
      tap((results) => console.log("Search results: " + JSON.stringify(results))),
      catchError(this.errorHandler),
    );
  }

  //UPDATE MOTIF
  updateMotif(motif: IMotif): Observable<IMotif> {
    return this.httpClient.put<IMotif>(`${this.motifMain}/putmotif`, motif).pipe(
      tap((motif) => console.log("Motif put: " + JSON.stringify(motif))),
      catchError(this.errorHandler),
    );
  }

  //DELETE MOTIF BY ID
  deleteMotif(id: number): Observable<IMotif> {
    return this.httpClient.delete<IMotif>(`${this.motifMain}/deletemotif/${id}`).pipe(catchError(this.errorHandler));
  }

  private errorHandler(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
