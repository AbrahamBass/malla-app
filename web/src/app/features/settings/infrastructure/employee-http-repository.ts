import { inject, Injectable } from '@angular/core';
import { Employee, NewEmployee } from '../domain/employee';
import { EmployeeRepository } from '../domain/employee-repository';
import { CatalogHttp } from './catalog-http';
import { EmployeeDto } from './employee-dto';
import { toEmployee, toNewEmployeeDto } from './employee-mapper';

const URL = '/api/employees';

@Injectable()
export class EmployeeHttpRepository extends EmployeeRepository {
  private readonly api = inject(CatalogHttp);

  async list(): Promise<readonly Employee[]> {
    return (await this.api.list<EmployeeDto>(URL)).map(toEmployee);
  }

  async create(draft: NewEmployee): Promise<Employee> {
    return toEmployee(await this.api.create<EmployeeDto>(URL, toNewEmployeeDto(draft)));
  }

  remove(id: string): Promise<void> {
    return this.api.remove(URL, id);
  }
}
