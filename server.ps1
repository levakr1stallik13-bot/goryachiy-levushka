# Small local web server for this site. Nothing needs to be installed.
param([int]$Port = 5500)

$types = @{ ".html" = "text/html; charset=utf-8"; ".css" = "text/css; charset=utf-8"; ".js" = "text/javascript; charset=utf-8" }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Site is running at http://localhost:$Port/"

while ($listener.IsListening) {
    $context = $listener.GetContext()
    try {
        $name = $context.Request.Url.AbsolutePath.TrimStart("/")
        if ($name -eq "") { $name = "index.html" }
        $file = Join-Path $PSScriptRoot $name
        $ext = [IO.Path]::GetExtension($file)
        # Serve only site files located directly in this folder
        if ($name -notmatch "[\\/]" -and $types.ContainsKey($ext) -and (Test-Path -LiteralPath $file -PathType Leaf)) {
            $bytes = [IO.File]::ReadAllBytes($file)
            $context.Response.ContentType = $types[$ext]
        } else {
            $context.Response.StatusCode = 404
            $bytes = [Text.Encoding]::UTF8.GetBytes("Not found")
        }
        $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {
        Write-Host $_
    } finally {
        $context.Response.Close()
    }
}
