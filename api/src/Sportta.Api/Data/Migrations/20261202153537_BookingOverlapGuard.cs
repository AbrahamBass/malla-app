using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sportta.Api.Data.Migrations
{
    public partial class BookingOverlapGuard : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("CREATE EXTENSION IF NOT EXISTS btree_gist;");
            migrationBuilder.Sql("""
                ALTER TABLE bookings ADD CONSTRAINT ex_bookings_no_overlap
                EXCLUDE USING gist (court_id WITH =, date WITH =, int4range(start_hour, end_hour) WITH &&)
                WHERE (status IN ('Pending', 'Confirmed', 'Completed'));
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER TABLE bookings DROP CONSTRAINT ex_bookings_no_overlap;");
        }
    }
}
