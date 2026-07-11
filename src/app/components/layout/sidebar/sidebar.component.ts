import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
  standalone: true,
})
export class SidebarComponent implements OnInit {
  ngOnInit(): void {
    localStorage.removeItem('activeTabPath');
    localStorage.removeItem('tabs');
  }

  @Input() menuItems: any[] = [];
  @Output() menuItemClick = new EventEmitter<any>();
  openMenus: { [key: string]: boolean } = {};

  constructor() {}

  addTab(menuItem: any) {
    this.menuItemClick.emit(menuItem);
  }

  toggleMenu(menuId: string): void {
    this.openMenus = {
      ...this.openMenus,
      [menuId]: !this.openMenus[menuId],
    };
  }
}
