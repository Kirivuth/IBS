import { Component, OnInit } from '@angular/core';
import { MatPaginatorModule } from '@angular/material/paginator';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { TabService } from '../../services/tab/tab.service'; // Import TabService

interface Item {
  id: number;
  name: string;
  code: string;
  category: string;
  price: string;
  quantity: string;
}

@Component({
  selector: 'app-inventory',
  imports: [MatPaginatorModule, RouterModule, CommonModule],
  templateUrl: './inventory.component.html',
  styleUrl: './inventory.component.css',
  standalone: true,
})
export class InventoryComponent implements OnInit {
  items: Item[] = [
    {
      id: 1,
      name: 'Apple iPhone 16 Promac',
      code: 'US0001',
      category: '1000',
      price: '1200$',
      quantity: '12',
    },
    {
      id: 2,
      name: 'Samsung S24 Ultra',
      code: 'US0002',
      category: '2000',
      price: '300$',
      quantity: '23',
    },
    {
      id: 3,
      name: 'Soany Experier S123',
      code: 'US0003',
      category: '3000',
      price: '500$',
      quantity: '45',
    },
    {
      id: 4,
      name: 'Macbook Pro 15Inc.',
      code: 'US0004',
      category: '4000',
      price: '500$',
      quantity: '100',
    },
  ];

  selectedItemId: number | null = null;

  constructor(private _tabService: TabService) {}

  ngOnInit(): void {
    // You can use ngOnInit for initial data loading or other setup if needed
  }

  selectRow(item: Item) {
    this.selectedItemId = item.id;
  }

  isRowSelected(item: Item): boolean {
    return this.selectedItemId === item.id;
  }

  openCreateNewUserTab() {
    this._tabService.openCreateInventoryFormTab();
  }

  openViewUserTab() {
    if (this.selectedItemId !== null) {
      this._tabService.openViewInventoryFormTab(this.selectedItemId);
    } else {
      console.warn('No item selected to view.');
    }
  }

  openDeleteUserTab() {
    if (this.selectedItemId !== null) {
      this._tabService.openDeleteInventoryFormTab(this.selectedItemId);
    } else {
      console.warn('No item selected to delete.');
    }
  }
}
