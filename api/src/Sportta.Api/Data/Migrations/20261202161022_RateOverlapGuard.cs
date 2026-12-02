using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sportta.Api.Data.Migrations
{
    public partial class RateOverlapGuard : Migration
    {
        private const string Minutes = "int4range(coalesce(extract(epoch FROM starts_at)::int, 0), coalesce(extract(epoch FROM ends_at)::int, 86400))";

        protected override void Up(MigrationBuilder migrationBuilder)
        {
            foreach (var target in new[] { "weekday", "date" })
                migrationBuilder.Sql($"ALTER TABLE rates ADD CONSTRAINT ex_rates_{target}_overlap EXCLUDE USING gist (business_id WITH =, {target} WITH =, {Minutes} WITH &&) WHERE ({target} IS NOT NULL);");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            foreach (var target in new[] { "weekday", "date" })
                migrationBuilder.Sql($"ALTER TABLE rates DROP CONSTRAINT ex_rates_{target}_overlap;");
        }
    }
}
