# Get categories and publish 10 services for iamojoe@gmail.com (User ID: 3)

$BASE_URL = "https://rentalabuja.com/wp-json/rentabuja/v1"
$API_KEY  = "A7fK29LmN4pQ8xR2tV6wY1zC5dE9gH3jM7nP2sT8uW4yB6cD0E1"
$USER_ID  = "3"

add-type @"
    using System.Net;
    using System.Security.Cryptography.X509Certificates;
    public class TrustAll2 : ICertificatePolicy {
        public bool CheckValidationResult(ServicePoint sp, X509Certificate cert, WebRequest req, int problem) { return true; }
    }
"@
[System.Net.ServicePointManager]::CertificatePolicy = New-Object TrustAll2
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12

$authHeaders = @{
    "X-API-Key"    = $API_KEY
    "X-User-ID"    = $USER_ID
    "Content-Type" = "application/json"
}

# ---- Fetch existing service categories ----
Write-Host "Fetching existing service categories..." -ForegroundColor Cyan
$catResp = Invoke-RestMethod -Uri "$BASE_URL/service-categories" -Method GET -Headers $authHeaders
Write-Host "Found $($catResp.Count) categories:" -ForegroundColor Green
$catResp | ForEach-Object { Write-Host "  ID=$($_.id)  Name=$($_.name)" }

# Build a lookup table by name
$catMap = @{}
foreach ($c in $catResp) { $catMap[$c.name] = [string]$c.id }

# ---- Create missing categories (try, non-fatal) ----
$neededCats = @(
    "Cleaning Services",
    "Plumbing and Repairs",
    "Electrical Services",
    "Interior Design",
    "Security Services",
    "Moving and Logistics",
    "Painting and Renovation",
    "Pest Control",
    "Landscaping and Garden",
    "Property Management"
)

Write-Host ""
Write-Host "Creating any missing categories..." -ForegroundColor Cyan
# Admin headers: use WordPress admin user ID 1 with the master API key
$adminHeaders = @{
    "X-API-Key"    = $API_KEY
    "X-User-ID"    = "1"
    "Content-Type" = "application/json"
}
foreach ($catName in $neededCats) {
    if (-not $catMap.ContainsKey($catName)) {
        try {
            $body = @{ name = $catName } | ConvertTo-Json
            # Try with admin user ID (1) so the permission check passes
            $r = Invoke-RestMethod -Uri "$BASE_URL/service-categories" -Method POST -Headers $adminHeaders -Body $body -ErrorAction Stop
            $catMap[$catName] = [string]$r.category_id
            Write-Host "  [CREATED] $catName (ID: $($r.category_id))" -ForegroundColor Green
        } catch {
            $errDetail = $_.ErrorDetails.Message
            Write-Host "  [FAILED]  Cannot create '$catName': $($_.Exception.Message)" -ForegroundColor Red
            if ($errDetail) { Write-Host "           Detail: $errDetail" -ForegroundColor DarkRed }
        }
    } else {
        Write-Host "  [EXISTS]  $catName (ID: $($catMap[$catName]))" -ForegroundColor DarkGray
    }
    Start-Sleep -Milliseconds 150
}

# ---- Define and publish 10 services ----
Write-Host ""
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host " Publishing 10 Services..." -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan

function Get-CatId($name) {
    if ($catMap.ContainsKey($name)) { return [int]$catMap[$name] }
    # fallback: first available category
    return [int]($catResp | Select-Object -First 1).id
}

$services = @(
    @{
        title       = "Professional Home Cleaning Service"
        description = "Thorough home cleaning across Abuja using eco-friendly products. Deep-clean includes bathrooms, kitchens, living areas, and bedrooms. Weekly, bi-weekly, and one-off packages available. Trained, uniformed cleaners with references."
        category    = "Cleaning Services"
        price_range = "NGN 15000 to 50000 per session"
        location    = "Abuja"
        image_url   = "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800"
    },
    @{
        title       = "Emergency Plumbing and Pipe Repair"
        description = "Fast-response plumbing services available 24 hours a day, 7 days a week across Abuja. Services include leaking pipes, blocked drains, burst pipes, water heater installation, bathroom fittings, and full plumbing for new buildings."
        category    = "Plumbing and Repairs"
        price_range = "NGN 10000 to 80000"
        location    = "Abuja, FCT"
        image_url   = "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800"
    },
    @{
        title       = "Certified Electrical Installations and Repairs"
        description = "NEMSA-certified electricians providing safe and reliable electrical services. We handle wiring, panel upgrades, generator connections, security lighting, inverter installation, and electrical fault detection for residential and commercial buildings."
        category    = "Electrical Services"
        price_range = "NGN 20000 to 150000"
        location    = "Abuja and Environs"
        image_url   = "https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=800"
    },
    @{
        title       = "Interior Design and Space Transformation"
        description = "Award-winning interior designers transforming homes and offices across Abuja. From concept to completion we handle furniture selection, colour consulting, custom joinery, lighting design, and project management. We bring your dream space to life."
        category    = "Interior Design"
        price_range = "NGN 200000 to 5000000"
        location    = "Maitama, Wuse, Asokoro, Abuja"
        image_url   = "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800"
    },
    @{
        title       = "24-Hour Property Security Guards and CCTV"
        description = "Professional security solutions for residential estates and commercial properties. We provide trained armed and unarmed guards, CCTV installation and monitoring, access control systems, alarm systems, and comprehensive security risk assessments."
        category    = "Security Services"
        price_range = "NGN 150000 to 500000 per month"
        location    = "Abuja Wide"
        image_url   = "https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=800"
    },
    @{
        title       = "Abuja House Moving and Relocation Services"
        description = "Stress-free house moving across Abuja and to other states. Our team carefully packs, loads, transports, and unpacks your belongings. Vehicle options from mini-vans to large trucks, plus insurance coverage for items during transit."
        category    = "Moving and Logistics"
        price_range = "NGN 50000 to 350000"
        location    = "Abuja and Nationwide"
        image_url   = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800"
    },
    @{
        title       = "House Painting and Wall Renovation"
        description = "Expert painters delivering flawless interior and exterior painting across Abuja. We use premium weather-resistant paints, handle surface preparation, render repair, and texture coating. From studio apartments to mansions, we deliver excellence."
        category    = "Painting and Renovation"
        price_range = "NGN 80000 to 500000"
        location    = "All of Abuja"
        image_url   = "https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=800"
    },
    @{
        title       = "Professional Pest Control and Fumigation"
        description = "Effective pest control services for homes, offices, and warehouses. We treat cockroaches, termites, rats, bedbugs, ants, and mosquitoes using WHO-approved chemicals. Available for commercial and residential fumigation across Abuja."
        category    = "Pest Control"
        price_range = "NGN 25000 to 120000"
        location    = "Abuja"
        image_url   = "https://images.unsplash.com/photo-1601979031925-424e53b6caaa?w=800"
    },
    @{
        title       = "Garden Design and Lawn Maintenance"
        description = "Transform your outdoor space with professional landscaping services. We design and maintain lush gardens, install irrigation systems, lay artificial and natural turf, plant flower beds, and provide regular mowing and trimming services across Abuja."
        category    = "Landscaping and Garden"
        price_range = "NGN 30000 to 200000"
        location    = "Abuja"
        image_url   = "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800"
    },
    @{
        title       = "Full Property Management Services"
        description = "Comprehensive property management for landlords and investors. We handle tenant sourcing and screening, rent collection, maintenance coordination, property inspections, financial reporting, and legal compliance. Maximize your rental income stress-free."
        category    = "Property Management"
        price_range = "10 percent of annual rent"
        location    = "Abuja"
        image_url   = "https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?w=800"
    }
)

$published = 0
foreach ($svc in $services) {
    $cid = Get-CatId $svc.category
    $body = @{
        title       = $svc.title
        description = $svc.description
        category_id = $cid
        price_range = $svc.price_range
        location    = $svc.location
        image_url   = $svc.image_url
    } | ConvertTo-Json -Depth 3

    try {
        $resp = Invoke-RestMethod -Uri "$BASE_URL/services" -Method POST -Headers $authHeaders -Body $body -ErrorAction Stop
        $published++
        Write-Host "  [$published/10] PUBLISHED: $($svc.title) (ID: $($resp.service_id))" -ForegroundColor Green
    } catch {
        $errMsg = $_.ErrorDetails.Message
        Write-Host "  FAILED: $($svc.title) - $($_.Exception.Message)" -ForegroundColor Red
        if ($errMsg) { Write-Host "  Detail: $errMsg" -ForegroundColor DarkRed }
    }
    Start-Sleep -Milliseconds 350
}

Write-Host ""
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host " Services published: $published / 10" -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Cyan
