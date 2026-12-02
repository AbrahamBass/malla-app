import { CatalogRepository } from './catalog-repository';
import { Employee, NewEmployee } from './employee';

export abstract class EmployeeRepository extends CatalogRepository<Employee, NewEmployee> {}
