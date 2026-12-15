import { ClassRepository } from '../domain/class-repository';
import { InstructorRepository } from '../domain/instructor-repository';
import { ClassHttpRepository } from '../infrastructure/class-http-repository';
import { InstructorHttpRepository } from '../infrastructure/instructor-http-repository';
import { ClassesPage } from './classes-page/classes-page';
import { classesRoutes } from './classes.routes';

describe('classesRoutes', () => {
  const route = classesRoutes[0];

  it('opens the classes page at the root of the feature', () => {
    expect(classesRoutes).toHaveLength(1);
    expect(route.path).toBe('');
    expect(route.component).toBe(ClassesPage);
  });

  it('binds the repository ports to the HTTP implementations', () => {
    expect(route.providers).toEqual(
      expect.arrayContaining([
        { provide: InstructorRepository, useClass: InstructorHttpRepository },
        { provide: ClassRepository, useClass: ClassHttpRepository },
      ]),
    );
  });
});
