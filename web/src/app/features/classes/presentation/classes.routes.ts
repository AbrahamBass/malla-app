import { Routes } from '@angular/router';
import { CancelClassSession } from '../application/cancel-class-session';
import { CancelEnrollment } from '../application/cancel-enrollment';
import { ClassesState } from '../application/classes-state';
import { CreateInstructor } from '../application/create-instructor';
import { EnrollStudent } from '../application/enroll-student';
import { GetClassAvailability } from '../application/get-class-availability';
import { InstructorsState } from '../application/instructors-state';
import { ListClassSessions } from '../application/list-class-sessions';
import { ListInstructors } from '../application/list-instructors';
import { NewEnrollmentState } from '../application/new-enrollment-state';
import { SaveInstructorOffers } from '../application/save-instructor-offers';
import { SaveInstructorSchedule } from '../application/save-instructor-schedule';
import { UpdateInstructor } from '../application/update-instructor';
import { UploadInstructorPhoto } from '../application/upload-instructor-photo';
import { ClassRepository } from '../domain/class-repository';
import { InstructorRepository } from '../domain/instructor-repository';
import { ClassHttpRepository } from '../infrastructure/class-http-repository';
import { InstructorHttpRepository } from '../infrastructure/instructor-http-repository';
import { ClassesPage } from './classes-page/classes-page';

export const classesRoutes: Routes = [
  {
    path: '',
    component: ClassesPage,
    providers: [
      { provide: InstructorRepository, useClass: InstructorHttpRepository },
      { provide: ClassRepository, useClass: ClassHttpRepository },
      ListInstructors,
      CreateInstructor,
      UpdateInstructor,
      SaveInstructorSchedule,
      SaveInstructorOffers,
      UploadInstructorPhoto,
      ListClassSessions,
      GetClassAvailability,
      EnrollStudent,
      CancelEnrollment,
      CancelClassSession,
      InstructorsState,
      ClassesState,
      NewEnrollmentState,
    ],
  },
];
