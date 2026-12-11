using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sportta.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class CashSearch : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "search_text",
                table: "cash_movements",
                type: "character varying(80)",
                maxLength: 80,
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "search_text",
                table: "cash_movements");
        }
    }
}
