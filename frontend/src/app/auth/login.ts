import { Component, inject } from "@angular/core";
import { PageHeader } from "../page-header/page-header";
import { FormControl, FormGroup, Validators, ReactiveFormsModule } from "@angular/forms";
import { AuthService } from "./auth.service";
import { ActivatedRoute, Router } from "@angular/router";
import { NgxTurnstileComponent, NgxTurnstileFormsModule } from "ngx-turnstile";
import { HttpErrorResponse } from "@angular/common/http";
import { ConfigService } from "../config/config.service";

@Component({
  selector: "app-login",
  imports: [PageHeader, ReactiveFormsModule, NgxTurnstileComponent, NgxTurnstileFormsModule],
  templateUrl: "./login.html",
  styleUrl: "./login.css",
})
export class Login {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private configService = inject(ConfigService);

  constructor(){
    this.siteKey = this.configService.getConfig()?.turnstileKey ?? "";
  }

  protected loginForm = new FormGroup({
    username: new FormControl<string>("", Validators.required),
    password: new FormControl<string>("", Validators.required),
    turnstileToken: new FormControl<string>("", Validators.required),
  });

  protected get username() {
    return this.loginForm.get("username") as FormControl;
  }

  protected get password() {
    return this.loginForm.get("password") as FormControl;
  }

  protected get turnstileToken() {
    return this.loginForm.get("turnstileToken") as FormControl;
  }

  protected errorMessage: string = "";

  protected siteKey: string = ""

  protected showValidationErrors: boolean = false;

  public ngOnInit() {

    this.authService.initialiseCsrf().subscribe();

    this.route.fragment.subscribe((frag) => {
      if (frag === "expired") {
        this.errorMessage = "Your session has expired";
      }
    });
  }

  protected redirectToHome() {
    this.router.navigate(["/home"]);
  }

  protected submit() {
    if (!this.turnstileToken.value) return;
    this.showValidationErrors = false;
    this.username.updateValueAndValidity();
    this.password.updateValueAndValidity();
    this.turnstileToken.updateValueAndValidity();

    if (this.loginForm.invalid) {
      this.showValidationErrors = true;
    } else {
      this.authService.login(this.username.value, this.password.value, this.turnstileToken.value).subscribe({
        next: () => {
          this.turnstileToken.reset();
          this.redirectToHome();
        },
        error: (e: HttpErrorResponse) => {
          this.turnstileToken.reset();

          if (e.status === 503) {
            this.errorMessage = "Something went wrong. Try again later";
          } else if (e.status === 429) {
            this.errorMessage = "Too many unsuccessful attempts"
          } else {
            this.errorMessage = "Login attempt unsuccessful";
          }
        },
      });
    }
  }
}
