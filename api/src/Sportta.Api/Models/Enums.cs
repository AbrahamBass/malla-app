namespace Sportta.Api.Models;

public enum EmployeeRole { Admin, Receptionist }

public enum BookingStatus { Pending, Confirmed, Completed, Cancelled, NoShow }

public enum BookingSource { Staff, Agent }

public enum PaymentMethod { Cash, CardTerminal, Transfer, Qr, Other }

public enum PaymentStatus { Pending, Paid, Failed, NeedsReview }

public enum MovementType { Income, Expense }

public enum MovementCategory { Booking, Sales, OtherIncome, Payroll, Supplies, Utilities, Rent, Maintenance, OtherExpense }

public enum MovementSource { Manual, Booking }

public enum JobStatus { Pending, Running, Succeeded, Dead }

public enum ListingStatus { Draft, PendingReview, Published, Rejected }
