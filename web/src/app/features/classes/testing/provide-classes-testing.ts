import { EnvironmentProviders, Provider } from '@angular/core';
import { provideUiTesting } from '../../../shared/testing/provide-ui-testing';
import { provideConfirmDialogTesting } from '../../../shared/ui/confirm-dialog/provide-confirm-dialog-testing';
import { CancelClassSession } from '../application/cancel-class-session';
import { CancelEnrollment } from '../application/cancel-enrollment';
import { ClassesState } from '../application/classes-state';
import { CreateInstructor } from '../application/create-instructor';
import { EnrollStudent } from '../application/enroll-student';
import { GetClassAvailability } from '../application/get-class-availability';
import { INITIAL_CLASS_DATE } from '../application/initial-class-date';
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
import { FakeClassRepository } from './fake-class-repository';
import { FakeInstructorRepository } from './fake-instructor-repository';

export const TEST_CLASS_DATE = '2026-10-08';

export function createClassesFakes() {
  return {
    instructors: new FakeInstructorRepository(),
    classes: new FakeClassRepository(),
  };
}

export function provideClassesTesting(
  fakes = createClassesFakes(),
): (Provider | EnvironmentProviders)[] {
  return [
    ...provideUiTesting(),
    ...provideConfirmDialogTesting(),
    { provide: INITIAL_CLASS_DATE, useValue: TEST_CLASS_DATE },
    { provide: InstructorRepository, useValue: fakes.instructors },
    { provide: ClassRepository, useValue: fakes.classes },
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
  ];
}
