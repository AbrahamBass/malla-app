FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/Sportta.Api/Sportta.Api.csproj src/Sportta.Api/
RUN dotnet restore src/Sportta.Api/Sportta.Api.csproj
COPY src/ src/
RUN dotnet publish src/Sportta.Api/Sportta.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
RUN mkdir -p /app/logs && chown -R $APP_UID /app/logs
USER $APP_UID
ENTRYPOINT ["dotnet", "Sportta.Api.dll"]
