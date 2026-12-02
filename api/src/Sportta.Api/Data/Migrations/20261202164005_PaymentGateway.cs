using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sportta.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class PaymentGateway : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "payment_gateway_configs",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    email = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    encrypted_password = table.Column<string>(type: "character varying(600)", maxLength: 600, nullable: false),
                    webhook_key_hash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    business_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_payment_gateway_configs", x => x.id);
                    table.ForeignKey(
                        name: "fk_payment_gateway_configs_businesses_business_id",
                        column: x => x.business_id,
                        principalTable: "businesses",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_payment_gateway_configs_business_id",
                table: "payment_gateway_configs",
                column: "business_id",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "payment_gateway_configs");
        }
    }
}
