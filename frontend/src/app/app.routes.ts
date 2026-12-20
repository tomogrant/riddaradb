import { CanActivateFn, Router, Routes } from "@angular/router";
import { Home } from "./landing/home/home";
import { SagaAll } from "./sagas/saga-all/saga-all";
import { SagaSingle } from "./sagas/saga-single/saga-single";
import { BibAll } from "./bib/bib-all/bib-all";
import { BibSingle } from "./bib/bib-single/bib-single";
import { MotifsAll } from "./motifs/motifs-all/motifs-all";
import { MsAll } from "./ms/ms-all/ms-all";
import { MsSingle } from "./ms/ms-single/ms-single";
import { Characters } from "./characters/characters";
import { Locations } from "./locations/locations";
import { Login } from "./auth/login";
import { About } from "./landing/about/about";
import { Admin } from "./admin/admin";
import { inject } from "@angular/core";
import { AuthService } from "./auth/auth.service";
import { ConfigService } from "./config/config.service";
import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { catchError, throwError } from "rxjs";

//Used in app.config.ts
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      const isLoginRequest = request.url.includes("auth/login");
      const isLogoutRequest = request.url.includes("auth/logout");

      if (error.status === 401 
        && !isLoginRequest 
        && !isLogoutRequest 
        && request.method !== "GET") {
        authService.logout().subscribe({
            next: () => router.navigate(["/login"])
        });
      }

      return throwError(() => error);
    }),
  );
};

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.$isAdmin() ? true : router.createUrlTree(["login"]);
};

export const siteLockedGuard: CanActivateFn = () => {
  const configService = inject(ConfigService);
  const authService = inject(AuthService);
  const router = inject(Router);

  return !configService.getConfig()?.siteLocked || authService.$loggedIn() ? true : router.createUrlTree(["login"]);
};

let siteTitle = "RiddaraDB"

export const routes: Routes = [
  { path: "login", component: Login, title: `${siteTitle} - Log in` },
  {
    path: "",
    canActivateChild: [siteLockedGuard],
    children: [
      { path: "", redirectTo: "/home", pathMatch: "full" },
      { path: "home", component: Home, title: `${siteTitle} - Home` },

      { path: "about", component: About, title: `${siteTitle} - About` },

      { path: "sagas", component: SagaAll, title: `${siteTitle} - Sagas` },
      { path: "sagas/:id", component: SagaSingle },
      { path: "sagas/action/:mode", component: SagaSingle, title: `${siteTitle} - Sagas` },

      { path: "bib", component: BibAll, title: `${siteTitle} - Bibliography` },
      { path: "bib/:id", component: BibSingle, title: `${siteTitle} - Bibliography entry` },
      { path: "bib/action/:mode", component: BibSingle, title: `${siteTitle} - Bibliography` },

      { path: "motifs", component: MotifsAll, title: `${siteTitle} - Folkloric motifs` },
      { path: "motifs/:searchterm", component: MotifsAll, title: `${siteTitle} - Folkloric motifs` },

      { path: "ms", component: MsAll, title: `${siteTitle} - Manuscripts` },
      { path: "ms/:id", component: MsSingle, title: `${siteTitle} - Manuscript entry` },
      { path: "ms/action/:mode/:repoid", component: MsSingle, title: `${siteTitle} - Manuscripts` },

      { path: "characters", component: Characters, title: `${siteTitle} - Characters` },

      { path: "locations", component: Locations, title: `${siteTitle} - Locations` },

      { path: "admin", component: Admin, canActivate: [adminGuard], title: `${siteTitle} - Admin` },
    ],
  },
];
