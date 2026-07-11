import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { MenuItem } from '../../interfaces/menu-item.interface';
import { DashboardComponent } from '../../components/dashboard/dashboard.component';
import { PosComponent } from '../../components/pos/pos.component';
import { UserComponent } from '../../components/user/user.component';
import { RoleComponent } from '../../components/role/role.component';
import { PermissionComponent } from '../../components/permission/permission.component';
import { CustomerComponent } from '../../components/customer/customer.component';
import { CustomerOweComponent } from '../../components/customer-owe/customer-owe.component';
import { CustomerHistoryComponent } from '../../components/customer-history/customer-history.component';
import { RptbestsaleComponent } from '../../components/report/rptbestsale/rptbestsale.component';
import { RptsummaryeComponent } from '../../components/report/rptsummarye/rptsummarye.component';
import { RptincomeComponent } from '../../components/report/rptincome/rptincome.component';
import { SupplierComponent } from '../../components/supplier/supplier.component';
import { InventoryComponent } from '../../components/inventory/inventory.component';
import { SettingComponent } from '../../components/setting/setting.component';

@Injectable({
  providedIn: 'root',
})
export class MenuService {
  // Use a BehaviorSubject to hold and expose the menu items
  // This allows synchronous access to the current value using .getValue()
  private _menuItems = new BehaviorSubject<MenuItem[]>([]); // Initialize with an empty array

  constructor() {
    // const actionButton: MenuItem[] = [
    //   {
    //     id: 1,
    //     name: 'user:write',
    //     menuId: 'users',
    //     function: 'I',
    //   },
    //   {
    //     id: 2,
    //     name: 'user:read',
    //     menuId: 'users',
    //     function: 'S',
    //   },
    //   {
    //     id: 3,
    //     name: 'user:edit',
    //     menuId: 'users',
    //     function: 'E',
    //   },
    //   {
    //     id: 4,
    //     name: 'user:delete',
    //     menuId: 'users',
    //     function: 'D',
    //   },
    // ];

    // Populate the BehaviorSubject with your static menu data
    // In a real app, this might come from an API call
    const initialMenuItems: MenuItem[] = [
      {
        id: 'dashboard',
        label: 'Dashboard',
        route: '/dashboard',
        icon: 'fa-solid fa-building-columns',
        contentComponent: DashboardComponent,
      },
      {
        id: 'pos',
        label: 'POS Screen',
        route: '/pos',
        icon: 'fa-solid fa-basket-shopping',
        contentComponent: PosComponent,
      },
      {
        id: 'adminTools',
        label: 'Admin Tools',
        icon: 'fas fa-tools',
        children: [
          {
            id: 'users',
            label: 'Users',
            route: '/admin/users/list',
            icon: 'fa-solid fa-users',
            contentComponent: UserComponent,
          },
          {
            id: 'roles',
            label: 'Roles',
            route: '/admin/roles/list',
            icon: 'fa-solid fa-sliders',
            contentComponent: RoleComponent,
          },
          {
            id: 'permissions',
            label: 'Permissions',
            route: '/admin/permissions/list',
            icon: 'fa-solid fa-list-check',
            contentComponent: PermissionComponent,
          },
        ],
      },
      {
        id: 'customers',
        label: 'Customers',
        icon: 'fa-solid fa-people-group',
        children: [
          {
            id: 'customerList',
            label: 'Customer Listing',
            route: '/customers/list',
            icon: 'fa-solid fa-list-ol',
            contentComponent: CustomerComponent,
          },
          {
            id: 'customerOwed',
            label: 'Customer Owed',
            route: '/customers/owed/list',
            icon: 'fa-solid fa-money-bills',
            contentComponent: CustomerOweComponent,
          },
          {
            id: 'customerHistory',
            label: 'Customer History',
            route: '/customers/history/list',
            icon: 'fa-solid fa-clock-rotate-left',
            contentComponent: CustomerHistoryComponent,
          },
        ],
      },
      {
        id: 'reports',
        label: 'Reports',
        icon: 'fa-solid fa-book-open',
        children: [
          {
            id: 'bestSales',
            label: 'Best Sales',
            route: '/reports/best-sales',
            icon: 'fa-solid fa-money-bill-trend-up',
            contentComponent: RptbestsaleComponent,
          },
          {
            id: 'summaryReport',
            label: 'Summary Report',
            route: '/reports/summary',
            icon: 'fa-solid fa-money-bill-transfer',
            contentComponent: RptsummaryeComponent,
          },
          {
            id: 'incomeReport',
            label: 'Income Report',
            route: '/reports/income',
            icon: 'fa-solid fa-money-check-dollar',
            contentComponent: RptincomeComponent,
          },
        ],
      },
      {
        id: 'suppliers',
        label: 'Suppliers',
        route: '/suppliers/list',
        icon: 'fa-solid fa-truck-droplet',
        contentComponent: SupplierComponent,
      },
      {
        id: 'inventory',
        label: 'Inventory',
        route: '/inventory/list',
        icon: 'fa-solid fa-warehouse',
        contentComponent: InventoryComponent,
      },
      {
        id: 'settings',
        label: 'Settings',
        route: '/settings/list',
        icon: 'fa-solid fa-building-shield',
        contentComponent: SettingComponent,
      },
    ];
    this._menuItems.next(initialMenuItems);
  }

  // Observable for when other components want to subscribe to menu changes
  getMenuItems(): Observable<MenuItem[]> {
    return this._menuItems.asObservable();
  }

  // Synchronous getter for the current value of menu items
  getMenuItemsValue(): MenuItem[] {
    return this._menuItems.getValue();
  }
}
