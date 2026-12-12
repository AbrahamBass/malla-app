# Quick 17: SDK pin that matches installed SDKs (api)

`api/global.json` required SDK 10.0.402, which is not installed on the dev machine (10.0.203 and 11.0.101), so `dotnet run` failed. The minimum is now 10.0.203 with rollForward latestFeature; the Docker image uses `sdk:10.0`, so deployment is unaffected.
Status: done. `dotnet build` and the 80 API tests pass under SDK 10.0.203.
