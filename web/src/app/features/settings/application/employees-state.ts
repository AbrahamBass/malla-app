import { inject, Injectable } from '@angular/core';
import { Employee, NewEmployee } from '../domain/employee';
import { EmployeeRepository } from '../domain/employee-repository';
import { CatalogState } from './catalog-state';

@Injectable()
export class EmployeesState extends CatalogState<Employee, NewEmployee> {
  constructor() {
    super(inject(EmployeeRepository));
  }
}
