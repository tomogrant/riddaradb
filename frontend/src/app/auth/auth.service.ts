import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { computed, inject, Injectable } from "@angular/core";
import { firstValueFrom, switchMap, tap } from "rxjs";
import { signal } from "@angular/core";
import { Roles } from "./roles";
import { IUserLoginResponse } from "./IUserLoginResponse";
import { Router } from "@angular/router";

@Injectable({
  providedIn: "root",
})
export class AuthService {
  private router = inject(Router);

  private $currentUserWritable = signal<IUserLoginResponse | null>(null);
  readonly $currentUser = this.$currentUserWritable.asReadonly();
  readonly $loggedIn = computed(() => this.$currentUser() !== null);
  readonly $isAdmin = computed(() => this.$currentUser()?.authorities.includes(Roles.ROLE_ADMINISTRATOR));

  authMain = "/api/auth";

  constructor(private httpClient: HttpClient) {}

  initialiseCsrf() {
    return this.httpClient
      .get(`${this.authMain}/csrf`, { withCredentials: true })
      .pipe(tap((data) => console.log("CSRF token: " + JSON.stringify(data))));
  }

  getCurrentUser() {
    return this.httpClient.get<IUserLoginResponse>(`${this.authMain}/me`, { withCredentials: true }).pipe(
      tap((user) => {
        this.$currentUserWritable.set(user);
      }),
    );
  }

  async isAuthenticated(): Promise<boolean> {
    try {
      await firstValueFrom(this.getCurrentUser());
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 401) {
        this.$currentUserWritable.set(null);
      }
    }

    if (!this.$loggedIn()) {
      this.router.navigate(["/login"], {fragment: "expired"});
      return false;
    } else {
      return true;
    }
  }

  login(username: string, password: string) {
    const body = new URLSearchParams();

    body.set("username", username);
    body.set("password", password);

    return this.httpClient
      .post(`${this.authMain}/login`, body.toString(), {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        withCredentials: true,
      })
      .pipe(switchMap(() => this.getCurrentUser()));
  }

  logout() {
    return this.httpClient
      .post(`${this.authMain}/logout`, {}, { withCredentials: true })
      .pipe(tap(() => this.$currentUserWritable.set(null)));
  }
}
