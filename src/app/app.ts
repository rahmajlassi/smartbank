import { Component, ChangeDetectorRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './app.html',
  styleUrls: ['./app.scss']
})
export class App implements AfterViewInit {

  showSplash = true;
  loggedIn = false; // ✅ correction

  pixels: { x: number; y: number; delay: number }[] = [];
  cols = 10;
  rows = 10;

  constructor(private cdr: ChangeDetectorRef,private router: Router) {
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const delay = ((y * this.cols + x) / (this.rows * this.cols)) * 4;
        this.pixels.push({ x, y, delay });
      }
    }
  }

  ngAfterViewInit() {
    if (typeof window === 'undefined') return;

    setTimeout(() => {
      this.showSplash = false;
      this.cdr.detectChanges();
    }, 4000);
  }
}
