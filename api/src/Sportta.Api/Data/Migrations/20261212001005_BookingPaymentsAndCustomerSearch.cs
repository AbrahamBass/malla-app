using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sportta.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class BookingPaymentsAndCustomerSearch : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "search_text",
                table: "customers",
                type: "character varying(160)",
                maxLength: 160,
                nullable: false,
                defaultValue: "");

            migrationBuilder.Sql(
                "UPDATE customers SET search_text = translate(lower(trim(full_name || ' ' || phone)), 'áéíóúüñ', 'aeiouun')");

            migrationBuilder.AddColumn<string>(
                name: "breb_key",
                table: "booking_payments",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "qr",
                table: "booking_payments",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "search_text",
                table: "customers");

            migrationBuilder.DropColumn(
                name: "breb_key",
                table: "booking_payments");

            migrationBuilder.DropColumn(
                name: "qr",
                table: "booking_payments");
        }
    }
}
