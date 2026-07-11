// E:/Kirivuth/IBS/src/app/components/tab/tabs-collection/tabs-collection.component.ts

import {
  Component,
  OnInit,
  OnDestroy,
  ComponentFactoryResolver, // May not be strictly needed for Angular 13+, but keep if used
  ViewChild,
  ViewContainerRef,
  ComponentRef,
  Type,
  ElementRef,
  Renderer2,
  ChangeDetectorRef,
  QueryList,
  ViewChildren,
  HostListener,
  AfterViewInit,
  AfterViewChecked,
} from '@angular/core';
import { TabService, TabItem } from '../../../services/tab/tab.service';
import { Subscription, Subject } from 'rxjs';
import { CommonModule, NgFor, NgClass } from '@angular/common';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Router, ActivatedRoute, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

// Import ALL components that can potentially be loaded into a tab dynamically
// MAKE SURE THESE PATHS AND COMPONENT NAMES ARE CORRECT IN YOUR PROJECT
import { InventoryComponent } from '../../inventory/inventory.component';
import { FormInventoryComponent } from '../../inventory/form-inventory/form-inventory.component';
import { DashboardComponent } from '../../dashboard/dashboard.component';
import { PosComponent } from '../../pos/pos.component';
import { UserComponent } from '../../user/user.component';
import { RoleComponent } from '../../role/role.component';
import { PermissionComponent } from '../../permission/permission.component';
import { CustomerComponent } from '../../customer/customer.component';
import { CustomerOweComponent } from '../../customer-owe/customer-owe.component';
import { CustomerHistoryComponent } from '../../customer-history/customer-history.component';
import { RptbestsaleComponent } from '../../report/rptbestsale/rptbestsale.component';
import { RptsummaryeComponent } from '../../report/rptsummarye/rptsummarye.component';
import { RptincomeComponent } from '../../report/rptincome/rptincome.component';
import { SupplierComponent } from '../../supplier/supplier.component';
import { SettingComponent } from '../../setting//setting.component';

@Component({
  selector: 'app-tabs-collection',
  imports: [
    CommonModule,
    NgFor,
    NgClass,
    MatMenuModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './tabs-collection.component.html',
  styleUrl: './tabs-collection.component.css',
  standalone: true,
})
export class TabsCollectionComponent
  implements OnInit, OnDestroy, AfterViewInit, AfterViewChecked
{
  tabs: TabItem[] = [];
  visibleTabs: TabItem[] = [];
  overflowTabs: TabItem[] = [];
  activeTabId: string | null = null;
  tabServiceSubscription!: Subscription;
  activeTabIdSubscription!: Subscription;

  @ViewChild('tabContentContainer', { read: ViewContainerRef })
  tabContentContainer!: ViewContainerRef;

  @ViewChild('tabsContainer') tabsContainer!: ElementRef;
  @ViewChild('moreButtonTrigger') moreButtonTrigger!: MatMenuTrigger;
  @ViewChild('moreButtonElement') moreButtonElement!: ElementRef;
  @ViewChildren('tabElement') tabElements!: QueryList<ElementRef>;

  private componentRefs: ComponentRef<any>[] = [];
  private checkOverflowTimeout: any;
  private destroy$ = new Subject<void>();

  constructor(
    private tabService: TabService,
    // Keep ComponentFactoryResolver if you are on an older Angular version (pre-13)
    // For Angular 13+, you can directly use `this.tabContentContainer.createComponent(component);`
    private componentFactoryResolver: ComponentFactoryResolver,
    private renderer: Renderer2, // Used for element manipulation if needed
    private changeDetectorRef: ChangeDetectorRef, // Crucial for manual change detection
    private router: Router,
    private route: ActivatedRoute // Used for relative routing if needed
  ) {}

  @HostListener('window:resize', ['$event'])
  onWindowResize(event: Event): void {
    this.scheduleOverflowCheck();
  }

  ngAfterViewInit(): void {
    // Give a small delay to allow all elements to render before checking overflow
    this.scheduleOverflowCheck();
  }

  ngAfterViewChecked(): void {
    // This hook runs frequently. Use with caution.
    // `scheduleOverflowCheck` already debounces, so this might be acceptable.
    this.scheduleOverflowCheck();
  }

  scheduleOverflowCheck(): void {
    clearTimeout(this.checkOverflowTimeout);
    this.checkOverflowTimeout = setTimeout(() => {
      this.determineVisibleTabs();
      // Use detectChanges here because determineVisibleTabs updates properties
      // that might not trigger change detection automatically.
      this.changeDetectorRef.detectChanges();
    }, 50); // Debounce to prevent excessive calls on resize/DOM changes
  }

  shouldShowOverflowMenu(): boolean {
    return this.overflowTabs.length > 0;
  }

  ngOnInit(): void {
    // Subscribe to tabs changes from TabService
    this.tabServiceSubscription = this.tabService.tabs.subscribe((newTabs) => {
      this.tabs = newTabs;
      this.scheduleOverflowCheck(); // Recalculate visibility on tab changes
    });

    // Subscribe to active tab ID changes from TabService
    this.activeTabIdSubscription = this.tabService.activeTabId.subscribe(
      (newActiveTabId) => {
        this.activeTabId = newActiveTabId;
        // Only render content if the container is available and there's an active tab
        if (this.tabContentContainer && newActiveTabId) {
          this.renderActiveTabContent();
        } else if (this.tabContentContainer && !newActiveTabId) {
          // Clear content if no active tab
          this.destroyAllComponents();
          this.tabContentContainer.clear();
        }
        this.scheduleOverflowCheck(); // Recalculate visible tabs if active one changes
      }
    );

    // Initial state setup if tabs are already present in service (e.g., from local storage)
    // The TabService itself manages loading from local storage and setting initial active tab
    // so this component mostly reacts to those changes.
  }

  ngOnDestroy(): void {
    if (this.tabServiceSubscription) {
      this.tabServiceSubscription.unsubscribe();
    }
    if (this.activeTabIdSubscription) {
      this.activeTabIdSubscription.unsubscribe();
    }
    this.destroyAllComponents(); // Clean up dynamic components
    this.destroy$.next(); // Signal completion to `takeUntil` operators
    this.destroy$.complete();
    clearTimeout(this.checkOverflowTimeout); // Clear any pending timeouts
  }

  onCloseTab(id: string): void {
    this.tabService.closeTab(id);
  }

  onTabClick(id: string): void {
    this.tabService.setActiveTab(id); // Navigation will be handled by TabService
  }

  onOverflowTabClick(tab: TabItem): void {
    this.tabService.setActiveTab(tab.id); // Navigation will be handled by TabService

    // Optional: Bring the clicked overflow tab to the front of the visible tabs
    // This is a UX preference.
    const currentTabs = this.tabService.getTabsValue();
    const index = currentTabs.findIndex((t: TabItem) => t.id === tab.id);
    if (index > -1) {
      const [movedTab] = currentTabs.splice(index, 1);
      const newOrderedTabs = [movedTab, ...currentTabs];
      this.tabService.setTabs(newOrderedTabs); // Update the TabService's tabs order
    }
  }

  // Adjusted to use getBoundingClientRect for more reliable width measurement
  private getTabActualWidth(tabId: string): number {
    const tabElement = this.tabElements?.find(
      (el) => el.nativeElement.getAttribute('data-tab-id') === tabId
    );
    // Add a small buffer (e.g., 20px) for padding/margin if not accurately captured by offsetWidth
    return tabElement
      ? tabElement.nativeElement.getBoundingClientRect().width
      : 175;
  }

  private determineVisibleTabs(): void {
    if (!this.tabsContainer || !this.tabs || this.tabs.length === 0) {
      this.visibleTabs = [];
      this.overflowTabs = [];
      this.changeDetectorRef.detectChanges(); // Ensure UI reflects empty state
      return;
    }

    this.visibleTabs = [];
    this.overflowTabs = [];

    const containerWidth = this.tabsContainer.nativeElement.offsetWidth;
    let currentWidth = 0;
    let moreButtonSpace = 0;

    // Estimate more button width if it's going to be visible
    // Use `clientWidth` for better accuracy if padding is internal
    const tempMoreButtonWidth = this.moreButtonElement?.nativeElement
      ? this.moreButtonElement.nativeElement.clientWidth + 15 // Add some margin/padding buffer
      : 80; // Default estimate if not rendered yet

    const totalContentWidthEstimate = this.tabs.reduce(
      (acc, tab) => acc + this.getTabActualWidth(tab.id),
      0
    );
    const willLikelyNeedMoreButton = totalContentWidthEstimate > containerWidth;

    if (willLikelyNeedMoreButton) {
      moreButtonSpace = tempMoreButtonWidth;
    }

    // Populate visible and overflow tabs
    for (const tab of this.tabs) {
      const tabWidth = this.getTabActualWidth(tab.id);

      if (currentWidth + tabWidth <= containerWidth - moreButtonSpace) {
        this.visibleTabs.push(tab);
        currentWidth += tabWidth;
      } else {
        this.overflowTabs.push(tab);
      }
    }

    // Ensure the active tab is always visible (and ideally as far left as possible without breaking order)
    if (
      this.activeTabId &&
      !this.visibleTabs.some((t: TabItem) => t.id === this.activeTabId)
    ) {
      const activeTabInTabs = this.tabs.find(
        (t: TabItem) => t.id === this.activeTabId
      );

      if (activeTabInTabs) {
        // Remove active tab from wherever it currently is (visible or overflow)
        this.visibleTabs = this.visibleTabs.filter(
          (t: TabItem) => t.id !== this.activeTabId
        );
        this.overflowTabs = this.overflowTabs.filter(
          (t: TabItem) => t.id !== this.activeTabId
        );

        // Add active tab to the beginning of visible tabs
        this.visibleTabs.unshift(activeTabInTabs);

        // Re-adjust visible tabs by pushing overflowing ones to the overflow list
        let recalculatedWidth = this.visibleTabs.reduce(
          (acc, tab) => acc + this.getTabActualWidth(tab.id),
          0
        );

        while (
          recalculatedWidth > containerWidth - moreButtonSpace &&
          this.visibleTabs.length > 1 // Ensure we don't remove the active tab itself
        ) {
          const lastVisibleTab = this.visibleTabs.pop();
          if (lastVisibleTab) {
            this.overflowTabs.unshift(lastVisibleTab); // Move to overflow
            recalculatedWidth -= this.getTabActualWidth(lastVisibleTab.id);
          }
        }
      }
    }

    this.changeDetectorRef.detectChanges(); // Final detectChanges to update the template
  }

  public renderActiveTabContent(): void {
    if (!this.tabContentContainer) {
      console.warn(
        'tabContentContainer is undefined. Cannot render tab content.'
      );
      return;
    }

    this.tabContentContainer.clear(); // Clear existing content
    this.destroyAllComponents(); // Destroy existing component instances

    if (this.activeTabId) {
      const activeTab = this.tabs.find(
        (tab: TabItem) => tab.id === this.activeTabId
      );
      if (activeTab && activeTab.contentComponent) {
        // Use createComponent directly on ViewContainerRef (preferred for Angular 13+)
        // If using an older Angular, you might need:
        // const factory = this.componentFactoryResolver.resolveComponentFactory(activeTab.contentComponent);
        // const componentRef = this.tabContentContainer.createComponent(factory);
        const componentRef = this.tabContentContainer.createComponent(
          activeTab.contentComponent
        );
        this.componentRefs.push(componentRef);

        // Pass data to the dynamically created component instance
        if (activeTab.data) {
          Object.assign(componentRef.instance, activeTab.data);
        }
        this.changeDetectorRef.detectChanges(); // Ensure the newly created component is rendered
      }
    }
  }

  private destroyAllComponents(): void {
    this.componentRefs.forEach((componentRef) => {
      componentRef.destroy();
    });
    this.componentRefs = [];
  }

  public trackByTabId(index: number, tab: TabItem): string {
    return tab.id;
  }
}
