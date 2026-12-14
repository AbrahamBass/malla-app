using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sportta.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class PublicProfile : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "show_on_landing",
                table: "courts",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "public_profiles",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    slug = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    city = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    city_slug = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    address = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    whatsapp = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    is_published = table.Column<bool>(type: "boolean", nullable: false),
                    hidden_by_platform = table.Column<bool>(type: "boolean", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    business_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_public_profiles", x => x.id);
                    table.ForeignKey(
                        name: "fk_public_profiles_businesses_business_id",
                        column: x => x.business_id,
                        principalTable: "businesses",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_public_profiles_business_id",
                table: "public_profiles",
                column: "business_id",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_public_profiles_city_slug_slug",
                table: "public_profiles",
                columns: new[] { "city_slug", "slug" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "public_profiles");

            migrationBuilder.DropColumn(
                name: "show_on_landing",
                table: "courts");
        }
    }
}
