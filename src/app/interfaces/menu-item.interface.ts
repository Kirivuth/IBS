import { Type } from '@angular/core';

export interface MenuItem {
  id: string;
  label: string;
  route?: string;
  icon?: string;
  children?: MenuItem[];
  contentComponent?: Type<any>; // <--- ADD THIS LINE
}
