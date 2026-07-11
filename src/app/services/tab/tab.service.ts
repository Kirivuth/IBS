// E:/Kirivuth/IBS/src/app/services/tab/tab.service.ts

import { Injectable, OnDestroy, Type } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { Subject, BehaviorSubject, Subscription } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';

// Import TabItem and MenuItem interfaces
import { MenuItem } from '../../interfaces/menu-item.interface';
import { MenuService } from '../menu/menu.service';

// Import specific components that can be opened as tabs (e.g., forms, main lists)
import { FormInventoryComponent } from '../../components/inventory/form-inventory/form-inventory.component';

// Import other main components that are referenced in your MenuService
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
import { InventoryComponent } from '../../components/inventory/inventory.component';
import { SupplierComponent } from '../../components/supplier/supplier.component';
import { SettingComponent } from '../../components/setting/setting.component';

export interface TabItem {
  id: string;
  label: string;
  contentComponent: Type<any>; // Changed to Type<any> for better type safety
  data?: any;
  route?: string;
  icon?: any; // Consider if this is needed for TabItem or just MenuItem
  closable?: boolean; // Added closable property
}

@Injectable({
  providedIn: 'root',
})
export class TabService implements OnDestroy {
  private _tabs = new BehaviorSubject<TabItem[]>([]); // Initialize empty, will load from storage
  public tabs = this._tabs.asObservable();

  private _activeTabId = new BehaviorSubject<string | null>(null);
  public activeTabId = this._activeTabId.asObservable();

  private destroy$ = new Subject<void>();
  private menuServiceSubscription: Subscription | undefined;

  // Maps to quickly look up components by route or ID
  private routeToComponentMap: Map<string, Type<any>> = new Map();
  private idToComponentMap: Map<string, Type<any>> = new Map();

  constructor(private router: Router, private menuService: MenuService) {
    // 1. Initialize component maps FIRST by subscribing to menu items
    this.initializeComponentMaps();

    // 2. AFTER maps are initialized, load tabs from local storage
    // Use a short delay with setTimeout to ensure `initializeComponentMaps`
    // has definitely populated `routeToComponentMap` and `idToComponentMap`
    // before `loadTabsFromLocalStorage` attempts to use them for re-mapping.
    setTimeout(() => {
      this.loadTabsFromLocalStorage(); // This method is now definitely present

      // Handle initial active tab if none loaded from storage
      if (this._activeTabId.value === null && this._tabs.value.length > 0) {
        this.setActiveTab(this._tabs.value[0].id, false); // Don't navigate again, router already navigated
      } else if (this._tabs.value.length === 0) {
        // If no tabs at all (e.g., first load or cleared), open default dashboard
        // this.openDefaultDashboardTab();
      }
    });

    // 3. Router events to sync tabs with navigation
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event: NavigationEnd) => {
        const currentRoutePath = event.urlAfterRedirects.split('?')[0];

        // Special handling for '/' route (empty tabs)
        // This logic ensures that if the user navigates to '/', the tab state is consistent.
        // It avoids clearing manually opened tabs unless there's no stored state.
        if (currentRoutePath === '/') {
          // If no tabs are stored and we're at the root, clear internal state and open dashboard
          if (
            !localStorage.getItem(this.localStorageKeyTabs) &&
            !localStorage.getItem(this.localStorageKeyActiveTab)
          ) {
            this.clearTabs(); // Clears all tabs and active tab if no storage
            // this.openDefaultDashboardTab(); // Re-open dashboard if all cleared and at root
          }
          return; // Exit as root route handled
        }

        // Try to find the corresponding menu item for the current route and open it as a tab
        // Use getMenuItemsValue() for synchronous access as maps are already built
        const contentComponent = this.routeToComponentMap.get(currentRoutePath);
        if (contentComponent) {
          const menuItem = this.findMenuItemRecursive(
            this.menuService.getMenuItemsValue(), // <-- NOW THIS EXISTS
            (item) => item.route === currentRoutePath
          );

          if (menuItem) {
            const tabItem = this.mapMenuItemToTabItem(menuItem);
            if (tabItem) {
              // Add or activate the tab, but do NOT force navigation again here
              // as we are already on the correct route
              this.addTab(tabItem, true, false); // Pass false for no additional navigation
            }
          }
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.menuServiceSubscription) {
      this.menuServiceSubscription.unsubscribe();
    }
  }

  // --- Initial Setup and Component Mapping ---
  private initializeComponentMaps(): void {
    // Subscribe to menu items to populate maps, and unsubscribe once done
    this.menuServiceSubscription = this.menuService
      .getMenuItems()
      .subscribe((menuItems) => {
        this.flattenAndMapMenuItems(menuItems);
        // console.log('Route to component map:', this.routeToComponentMap);
        // console.log('ID to component map:', this.idToComponentMap);
      });
  }

  private flattenAndMapMenuItems(items: MenuItem[]): void {
    items.forEach((item) => {
      // Only map items that have a route and a contentComponent defined
      if (item.route && item.contentComponent) {
        this.routeToComponentMap.set(item.route, item.contentComponent);
        this.idToComponentMap.set(item.id, item.contentComponent);
      }
      if (item.children) {
        this.flattenAndMapMenuItems(item.children); // Recursively map children
      }
    });
  }

  // --- Helper to find menu item from MenuService's structure ---
  private findMenuItemRecursive(
    items: MenuItem[],
    predicate: (item: MenuItem) => boolean
  ): MenuItem | undefined {
    for (const item of items) {
      if (predicate(item)) {
        return item;
      }
      if (item.children) {
        const foundChild = this.findMenuItemRecursive(item.children, predicate);
        if (foundChild) {
          return foundChild;
        }
      }
    }
    return undefined;
  }

  // Helper to map a MenuItem to a TabItem
  private mapMenuItemToTabItem(menuItem: MenuItem): TabItem | undefined {
    // With `contentComponent` now directly on MenuItem, this mapping is more straightforward.
    if (!menuItem.contentComponent) {
      console.warn(
        `Menu item "${menuItem.label}" (ID: ${menuItem.id}, Route: ${menuItem.route}) does not have a contentComponent defined. Cannot map to TabItem.`
      );
      return undefined;
    }
    return {
      id: menuItem.id,
      label: menuItem.label,
      contentComponent: menuItem.contentComponent, // Directly use from MenuItem
      route: menuItem.route,
      icon: menuItem.icon, // Include icon if you want it in TabItem
      closable: true, // Default menu item tabs to closable
    };
  }

  private openDefaultDashboardTab(): void {
    // Access the direct value of menu items since `initializeComponentMaps` should have completed
    const menuItems = this.menuService.getMenuItemsValue(); // <-- NOW THIS EXISTS
    const dashboardItem = this.findMenuItemRecursive(
      menuItems,
      (item) => item.id === 'dashboard' || item.route === '/dashboard'
    );
    if (dashboardItem) {
      const dashboardTab = this.mapMenuItemToTabItem(dashboardItem);
      if (dashboardTab) {
        this.addTab(dashboardTab, true, false); // Don't navigate if opening as default
      }
    } else {
      console.warn(
        'Dashboard menu item not found. Cannot open default dashboard tab.'
      );
    }
  }

  // --- Public Methods for Tab Management ---

  public getTabsValue(): TabItem[] {
    return this._tabs.getValue();
  }

  public getActiveTabIdValue(): string | null {
    return this._activeTabId.getValue();
  }

  // Method to be called by navigation/sidebar component to open menu-driven tabs
  public openMenuItemTab(menuItem: MenuItem): void {
    const tabItem = this.mapMenuItemToTabItem(menuItem);
    if (tabItem) {
      this.addTab(tabItem, true, true); // Add and set active, navigate if route exists
    } else {
      console.warn(
        `Could not open tab for menu item: ${menuItem.label}. Check console for details.`
      );
    }
  }

  // Generic addTab method, with an optional `doNavigate` flag
  public addTab(
    tab: TabItem,
    setActive: boolean = true,
    doNavigate: boolean = true
  ): void {
    const currentTabs = this._tabs.getValue();
    const existingTab = currentTabs.find((t) => t.id === tab.id);

    if (!existingTab) {
      const tabToAdd: TabItem = {
        ...tab,
        closable: tab.closable ?? true, // Default to closable if not specified
      };
      const newTabs = [...currentTabs, tabToAdd];
      this._tabs.next(newTabs);
      this.storeTabs(newTabs);
      if (setActive) {
        this.setActiveTab(tab.id, doNavigate); // Pass doNavigate to setActiveTab
      }
      console.log(
        'Tab added:',
        tab.id,
        'Current tabs:',
        newTabs.map((t) => t.id)
      );
    } else {
      // If tab exists, update its properties (e.g., contentComponent if dynamic) and activate
      const updatedTabs = currentTabs.map((t) =>
        t.id === tab.id
          ? { ...t, contentComponent: tab.contentComponent, data: tab.data }
          : t
      );
      this._tabs.next(updatedTabs);
      this.storeTabs(updatedTabs);
      if (setActive) {
        this.setActiveTab(tab.id, doNavigate); // Pass doNavigate to setActiveTab
      }
      console.log('Tab already open, setting active:', tab.id);
    }
  }

  public closeTab(id: string): void {
    const currentTabs = this._tabs.getValue();
    const tabToCloseIndex = currentTabs.findIndex((tab) => tab.id === id);

    if (tabToCloseIndex > -1) {
      const tabToClose = currentTabs[tabToCloseIndex];
      // Prevent closing non-closable tabs
      if (tabToClose.closable === false) {
        console.warn(`Tab with ID '${id}' is not closable.`);
        return;
      }

      const newTabs = currentTabs.filter((tab) => tab.id !== id);
      this._tabs.next(newTabs);
      this.storeTabs(newTabs);

      if (this._activeTabId.getValue() === id) {
        const newActiveTabId =
          newTabs.length > 0
            ? newTabs[Math.min(tabToCloseIndex, newTabs.length - 1)]?.id
            : null;
        this.setActiveTab(newActiveTabId); // Fixed: accepts null, navigation handled inside
      }
      console.log(
        'Tab closed:',
        id,
        'Remaining tabs:',
        newTabs.map((t) => t.id)
      );
    }
  }

  // Corrected type: string | null. Added doNavigate flag.
  public setActiveTab(id: string | null, doNavigate: boolean = true): void {
    if (this._activeTabId.getValue() !== id) {
      this._activeTabId.next(id);
      this.storeActiveTabId(id);

      // Navigate to the tab's route if it exists and `doNavigate` is true
      if (doNavigate && id !== null) {
        const activeTab = this._tabs.getValue().find((tab) => tab.id === id);
        if (activeTab?.route && this.router.url !== activeTab.route) {
          this.router
            .navigate([activeTab.route])
            .catch((err) => console.error('Navigation error:', err));
        } else if (!activeTab?.route) {
          // If the active tab has no route, but we need to navigate, go to root or do nothing
          console.warn(
            `Active tab '${id}' has no associated route for navigation.`
          );
        }
      } else if (doNavigate && id === null) {
        // If no active tab and doNavigate is true, navigate to root or a default empty state
        if (this.router.url !== '/') {
          this.router
            .navigate(['/'])
            .catch((err) => console.error('Navigation to root error:', err));
        }
      }
    }
  }

  public setTabs(tabs: TabItem[]): void {
    this._tabs.next(tabs);
    this.storeTabs(tabs);
  }

  private clearTabs(): void {
    localStorage.removeItem(this.localStorageKeyTabs);
    localStorage.removeItem(this.localStorageKeyActiveTab);
    this._tabs.next([]);
    this._activeTabId.next(null);
  }

  openCreateInventoryFormTab(): void {
    const tabId = 'create-inventory-form';
    this.addTab(
      {
        id: tabId,
        icon: 'fa-solid fa-add',
        label: 'Register Inventory',
        contentComponent: FormInventoryComponent,
        route: '/inventory/create',
        closable: true,
        data: { viewMode: 'create' },
        //  data: { viewMode: false },
      },
      true,
      true
    ); // Set active, and navigate
  }

  openViewInventoryFormTab(itemId: number): void {
    const tabId = `view-inventory-${itemId}`;
    this.addTab(
      {
        id: tabId,
        icon: 'fa-solid fa-eye',
        label: `View Inventory ${itemId}`,
        contentComponent: FormInventoryComponent,
        route: `/inventory/view/${itemId}`,
        closable: true,
        data: { itemId: itemId, viewMode: 'view' },
        //  data: { viewMode: false },
      },
      true,
      true
    ); // Set active, and navigate
  }

  openDeleteInventoryFormTab(itemId: number): void {
    const tabId = `delete-inventory-${itemId}`;
    this.addTab(
      {
        id: tabId,
        icon: 'fa-solid fa-trash',
        label: `Delete Inventory ${itemId}`,
        contentComponent: FormInventoryComponent,
        route: `/inventory/delete/${itemId}`,
        closable: true,
        data: { itemId: itemId, viewMode: 'delete' },
        //  data: { viewMode: false },
      },
      true,
      true
    ); // Set active, and navigate
  }

  // --- Local Storage Management ---
  private localStorageKeyTabs = 'tabs';
  private localStorageKeyActiveTab = 'activeTabId';

  private loadTabsFromLocalStorage(): void {
    const storedTabs = this.getStoredTabs();
    const storedActiveTabId = this.getStoredActiveTabId();

    if (storedTabs.length > 0) {
      this._tabs.next(storedTabs);
      if (
        storedActiveTabId &&
        storedTabs.some((tab) => tab.id === storedActiveTabId)
      ) {
        this._activeTabId.next(storedActiveTabId);
      } else {
        this._activeTabId.next(storedTabs[0].id); // Fallback to first tab
      }
    } else {
      this._tabs.next([]);
      this._activeTabId.next(null);
    }
  }

  private getStoredTabs(): TabItem[] {
    const storedTabs = localStorage.getItem(this.localStorageKeyTabs);
    try {
      const parsedTabs: any[] = storedTabs ? JSON.parse(storedTabs) : [];
      const remappedTabs: TabItem[] = parsedTabs
        .map((storedTab: any) => {
          let contentComponent: Type<any> | undefined;

          // Priority 1: Specific forms defined in TabService
          if (
            storedTab.id === 'create-inventory-form' ||
            storedTab.id.startsWith('view-inventory-')
          ) {
            contentComponent = FormInventoryComponent;
          } else if (
            storedTab.route &&
            this.routeToComponentMap.has(storedTab.route)
          ) {
            // Priority 2: Mapped by route from MenuService
            contentComponent = this.routeToComponentMap.get(storedTab.route);
          } else if (storedTab.id && this.idToComponentMap.has(storedTab.id)) {
            // Priority 3: Mapped by ID from MenuService
            contentComponent = this.idToComponentMap.get(storedTab.id);
          }

          if (!contentComponent) {
            console.warn(
              `Could not re-map contentComponent for tab ID: ${storedTab.id}, route: ${storedTab.route}. This tab will be dropped from stored state. Ensure it's defined in MenuService or manually mapped in TabService's getStoredTabs logic.`
            );
            return null;
          }

          return {
            id: storedTab.id,
            label: storedTab.label,
            contentComponent: contentComponent,
            route: storedTab.route,
            data: storedTab.data,
            icon: storedTab.icon,
            closable: storedTab.closable ?? true,
          } as TabItem;
        })
        .filter((tab: TabItem | null) => tab !== null) as TabItem[];

      return remappedTabs;
    } catch (e) {
      console.error('Failed to parse or re-map stored tabs:', e);
      localStorage.removeItem(this.localStorageKeyTabs);
      localStorage.removeItem(this.localStorageKeyActiveTab);
      return [];
    }
  }

  private getStoredActiveTabId(): string | null {
    return localStorage.getItem(this.localStorageKeyActiveTab);
  }

  private storeTabs(tabs: TabItem[]): void {
    const tabsToStore = tabs.map((tab) => {
      const { contentComponent, ...rest } = tab; // Exclude contentComponent
      return rest;
    });
    localStorage.setItem(this.localStorageKeyTabs, JSON.stringify(tabsToStore));
  }

  private storeActiveTabId(id: string | null): void {
    if (id !== null) {
      localStorage.setItem(this.localStorageKeyActiveTab, id);
    } else {
      localStorage.removeItem(this.localStorageKeyActiveTab);
    }
  }
}
