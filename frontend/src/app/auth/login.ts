import { Component, inject } from '@angular/core';
import { PageHeader } from '../page-header/page-header';
import { FormControl, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from './auth.service';
import { ActivatedRoute, Router } from '@angular/router';

enum LoginStatus {
  OK = "OK",
  EXPIRED = "EXPIRED",
  UNSUCCESSFUL = "UNSUCCESSFUL"
}

@Component({
  selector: 'app-login',
  imports: [PageHeader, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login{

    private authService = inject(AuthService);
    private router = inject(Router);
    private route = inject(ActivatedRoute);

  protected loginForm = new FormGroup({
    username: new FormControl<string>("", Validators.required),
    password: new FormControl<string>("", Validators.required),
  });

  protected get username() {
    return this.loginForm.get("username") as FormControl;
  }

  protected get password() {
    return this.loginForm.get("password") as FormControl;
  }

  protected loginStatus: LoginStatus = LoginStatus.OK;
  protected readonly LoginStatus = LoginStatus;

  protected showValidationErrors: boolean = false;

  public ngOnInit(){
    this.authService.initialiseCsrf().subscribe();

    this.route.fragment.subscribe((frag) => {
     if (frag === "expired"){
      this.loginStatus = LoginStatus.EXPIRED;
     }
    });
  }

  protected redirectToHome(){
    this.router.navigate(['/home']);
  }

  protected submit(){
    this.showValidationErrors = false;
    this.loginStatus = LoginStatus.OK;
    this.username.updateValueAndValidity();
    this.password.updateValueAndValidity();

    if (this.loginForm.invalid){
      this.showValidationErrors = true;
    }
    
    else{
      this.authService.login(this.username.value, this.password.value).subscribe(
        {
          next: () => {
            this.redirectToHome();
          },
          error: () => this.loginStatus = LoginStatus.UNSUCCESSFUL
        }
      );
    }
  }

}
