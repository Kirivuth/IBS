import { CommonModule } from '@angular/common';
import { Component, OnInit, Input } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';

@Component({
  selector: 'app-form-inventory',
  imports: [MatTabsModule, CommonModule],
  templateUrl: './form-inventory.component.html',
  styleUrl: './form-inventory.component.css',
  standalone: true,
})
export class FormInventoryComponent implements OnInit {
  @Input() itemId: string | undefined; // Changed to string as path parsing gives string
  // @Input() viewMode: boolean = false;
  @Input() viewMode: string | undefined;

  isSave: boolean = false;
  isVerify: boolean = false;
  isHold: boolean = false;
  isClear: boolean = false;
  isModify: boolean = false;
  isReject: boolean = false;
  isApprove: boolean = false;
  isDelete: boolean = false;
  isMore: boolean = false;

  constructor() {}

  ngOnInit(): void {
    // if (this.viewMode && this.itemId) {
    //   console.log(
    //     `FormInventoryComponent opened in view mode for item ID: ${this.itemId}`
    //   );
    //   // Now you can use this.itemId to fetch the specific inventory item data
    //   // For example, call a service: this.inventoryService.getItem(this.itemId).subscribe(...)
    // } else {
    //   console.log('FormInventoryComponent opened in create mode.');
    //   // Initialize form for creating a new item
    // }
    this.manageFormActionButton();
  }

  manageFormActionButton() {
    if (this.viewMode === 'create') {
      this.isSave = true;
      this.isVerify = true;
      this.isHold = true;
      this.isClear = true;
      this.isMore = true;
      console.log('Form Create');
    } else if (this.viewMode === 'view') {
      this.isModify = true;
      // this.isReject = true;
      // this.isApprove = true;
      this.isMore = true;
      console.log('Form View');
    } else if (this.viewMode === 'delete') {
      this.isDelete = true;
      console.log('Form Delete');
    }
  }
}
