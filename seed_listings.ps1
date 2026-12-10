# =====================================================
# RentAbuja - Seed 10 Properties + 10 Services
# For user: iamojoe@gmail.com
# =====================================================

$BASE_URL = "https://rentalabuja.com/wp-json/rentabuja/v1"
$API_KEY  = "A7fK29LmN4pQ8xR2tV6wY1zC5dE9gH3jM7nP2sT8uW4yB6cD0E1"

# Ignore SSL errors (dev convenience)
add-type @"
    using System.Net;
    using System.Security.Cryptography.X509Certificates;
    public class TrustAll : ICertificatePolicy {
        public bool CheckValidationResult(ServicePoint sp, X509Certificate cert, WebRequest req, int problem) { return true; }
    }
"@
[System.Net.ServicePointManager]::CertificatePolicy = New-Object TrustAll
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Endpoint,
        [hashtable]$Body = @{},
        [string]$UserId = ""
    )
    $uri = "$BASE_URL$Endpoint"
    $headers = @{
        "X-API-Key"    = $API_KEY
        "Content-Type" = "application/json"
    }
    if ($UserId) { $headers["X-User-ID"] = $UserId }

    try {
        $json = $Body | ConvertTo-Json -Depth 5
        $response = Invoke-RestMethod -Uri $uri -Method $Method -Headers $headers -Body $json -ErrorAction Stop
        return $response
    } catch {
        $errorBody = $_.ErrorDetails.Message
        Write-Host "  ERROR on $Method $Endpoint : $($_.Exception.Message)" -ForegroundColor Red
        if ($errorBody) { Write-Host "  Body: $errorBody" -ForegroundColor DarkRed }
        return $null
    }
}

# ---- STEP 1: LOGIN ----------------------------------------
Write-Host ""
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host " STEP 1: Logging in as iamojoe@gmail.com" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan

$loginBody = @{ email = "iamojoe@gmail.com"; password = "1234567890" }
$loginResp  = Invoke-Api -Method POST -Endpoint "/users/login" -Body $loginBody

if (-not $loginResp -or -not $loginResp.user) {
    Write-Host ""
    Write-Host "Login failed. Password 'password123' was incorrect." -ForegroundColor Red
    Write-Host "Please edit this script and update the password on the loginBody line." -ForegroundColor Yellow
    exit 1
}

$USER_ID   = [string]$loginResp.user.id
$FULL_NAME = $loginResp.user.full_name
Write-Host "  Logged in: $FULL_NAME  (ID: $USER_ID)" -ForegroundColor Green

# ---- STEP 2: SERVICE CATEGORIES ---------------------------
Write-Host ""
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host " STEP 2: Fetching / Creating Service Categories" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan

$categoriesResp = Invoke-Api -Method GET -Endpoint "/service-categories" -UserId $USER_ID
$existingCats   = @{}
if ($categoriesResp) {
    foreach ($cat in $categoriesResp) {
        $existingCats[$cat.name] = [string]$cat.id
    }
    Write-Host "  Found $($categoriesResp.Count) existing categorie(s) on the server." -ForegroundColor DarkGray
}

$neededCategories = @(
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

$categoryIds = @{}
foreach ($catName in $neededCategories) {
    if ($existingCats.ContainsKey($catName)) {
        $categoryIds[$catName] = $existingCats[$catName]
        Write-Host "  [EXISTS]  $catName (ID: $($existingCats[$catName]))" -ForegroundColor DarkGray
    } else {
        # Category creation requires admin permissions; handle 403 gracefully
        $uri     = "$BASE_URL/service-categories"
        $headers = @{ "X-API-Key" = $API_KEY; "Content-Type" = "application/json"; "X-User-ID" = $USER_ID }
        $body    = @{ name = $catName } | ConvertTo-Json
        try {
            $resp = Invoke-RestMethod -Uri $uri -Method POST -Headers $headers -Body $body -ErrorAction Stop
            $categoryIds[$catName] = [string]$resp.category_id
            Write-Host "  [CREATED] $catName (ID: $($resp.category_id))" -ForegroundColor Green
        } catch {
            # 403 = admin-only; fall back to first available category so services can still be seeded
            $errMsg = $_.ErrorDetails.Message
            Write-Host "  [SKIP]    Cannot create '$catName' ($(  $_.Exception.Message)). Will use fallback category." -ForegroundColor Yellow
            if ($errMsg) { Write-Host "            Detail: $errMsg" -ForegroundColor DarkYellow }
            $fallbackId = if ($categoriesResp) { [string]($categoriesResp | Select-Object -First 1).id } else { "" }
            if ($fallbackId) { $categoryIds[$catName] = $fallbackId }
        }
    }
    Start-Sleep -Milliseconds 200
}

# Helper: resolve a category name to its integer ID (falls back to first available)
function Get-CatId([string]$name) {
    if ($categoryIds.ContainsKey($name) -and $categoryIds[$name]) {
        return [int]$categoryIds[$name]
    }
    if ($categoriesResp) {
        return [int]($categoriesResp | Select-Object -First 1).id
    }
    return 0
}

# ---- STEP 3: PUBLISH 10 PROPERTIES ------------------------
Write-Host ""
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host " STEP 3: Publishing 10 Properties" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan

$p1 = @{
    title       = "Luxury 3 Bedroom Apartment in Maitama"
    description = "A stunning fully-furnished 3-bedroom apartment in the prestigious Maitama district. Features top-of-the-line finishes, 24/7 power supply, ample parking, and a rooftop terrace with panoramic city views. Ideal for executives and diplomats."
    type        = "apartment"; purpose = "rent"; price = 4500000
    state       = "Abuja"; city = "Abuja"; area = "Maitama"
    address     = "Plot 12, Usuma Street, Maitama, Abuja"
    image_url   = "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800"
    features    = @("3 Bedrooms","3 Bathrooms","Swimming Pool","24/7 Power","CCTV Security","Gym","Rooftop Terrace","Parking Space")
    latitude    = 9.0820; longitude = 7.4891
}

$p2 = @{
    title       = "Modern 2 Bedroom Flat in Wuse 2"
    description = "Beautifully designed 2-bedroom self-contained flat in the heart of Wuse 2. Walking distance to banks and restaurants. Fully tiled with modern kitchen fittings, constant water supply, and 20-hours daily power supply."
    type        = "apartment"; purpose = "rent"; price = 2800000
    state       = "Abuja"; city = "Abuja"; area = "Wuse 2"
    address     = "No. 7, Aminu Kano Crescent, Wuse 2, Abuja"
    image_url   = "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800"
    features    = @("2 Bedrooms","2 Bathrooms","Constant Water","20-Hr Power","Modern Kitchen","Parking")
    latitude    = 9.0711; longitude = 7.4788
}

$p3 = @{
    title       = "Executive 4 Bedroom Duplex for Sale in Asokoro"
    description = "Exquisite 4-bedroom duplex for sale in Asokoro. Spanning 450 sqm with marble flooring, smart home automation, a private swimming pool, boys quarters, and a beautiful garden. Perfect for affluent families."
    type        = "duplex"; purpose = "sale"; price = 180000000
    state       = "Abuja"; city = "Abuja"; area = "Asokoro"
    address     = "Close 5, Femi Okunnu Street, Asokoro, Abuja"
    image_url   = "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800"
    features    = @("4 Bedrooms","5 Bathrooms","Private Pool","Smart Home","Boys Quarters","Garden","3-Car Garage","Solar Power")
    latitude    = 9.0559; longitude = 7.5243
}

$p4 = @{
    title       = "Affordable Studio Apartment in Gwarinpa"
    description = "Cozy and affordable studio apartment in Gwarinpa Estate. Suitable for young professionals and students. Fitted kitchen, fully tiled, and access to estate amenities including a shopping complex."
    type        = "apartment"; purpose = "rent"; price = 650000
    state       = "Abuja"; city = "Abuja"; area = "Gwarinpa"
    address     = "3rd Avenue, Gwarinpa Estate, Abuja"
    image_url   = "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800"
    features    = @("Studio","1 Bathroom","Fitted Kitchen","Estate Security","Water Supply")
    latitude    = 9.1122; longitude = 7.3950
}

$p5 = @{
    title       = "Commercial Office Space in Central Business District"
    description = "Premium open-plan office space for lease in the CBD of Abuja. 500 sqm of modern workspace with high-speed fiber internet, conference rooms, reception area, 24/7 security, and dedicated parking for 10 vehicles."
    type        = "commercial"; purpose = "rent"; price = 12000000
    state       = "Abuja"; city = "Abuja"; area = "Central Business District"
    address     = "Plot 774, Cadastral Zone A0, CBD, Abuja"
    image_url   = "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800"
    features    = @("500 sqm","Open Plan","Conference Rooms","Fiber Internet","10 Parking Spots","24/7 Security","Reception")
    latitude    = 9.0579; longitude = 7.4951
}

$p6 = @{
    title       = "Spacious 5 Bedroom Mansion with Jabi Lake View"
    description = "A magnificent 5-bedroom mansion with breathtaking views of Jabi Lake. Features a home cinema, wine cellar, infinity pool, smart home system, 3 master en-suite bedrooms, and a well-manicured garden."
    type        = "house"; purpose = "sale"; price = 350000000
    state       = "Abuja"; city = "Abuja"; area = "Jabi"
    address     = "Lakeside Close, Jabi, Abuja"
    image_url   = "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800"
    features    = @("5 Bedrooms","6 Bathrooms","Infinity Pool","Home Cinema","Wine Cellar","Smart Home","Gated Compound","Garden")
    latitude    = 9.0797; longitude = 7.4317
}

$p7 = @{
    title       = "Newly Built 3 Bedroom Terrace in Life Camp"
    description = "Brand new 3-bedroom terrace house in the serene Life Camp neighbourhood. Features POP ceilings, Italian tiles, a modern kitchen with granite countertops, wardrobes in all rooms, and a paved compound."
    type        = "terrace"; purpose = "sale"; price = 45000000
    state       = "Abuja"; city = "Abuja"; area = "Life Camp"
    address     = "Block D, Life Camp Estate, Abuja"
    image_url   = "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800"
    features    = @("3 Bedrooms","3 Bathrooms","POP Ceilings","Italian Tiles","Granite Countertops","Wardrobes","Security Post")
    latitude    = 9.1003; longitude = 7.4128
}

$p8 = @{
    title       = "1 Bedroom Self-Contain in Kubwa"
    description = "Clean and well-maintained 1-bedroom self-contain in Kubwa. Includes a spacious sitting room, functional kitchen, toilet and bathroom, and adequate ventilation. Secured neighbourhood with easy access to the expressway."
    type        = "apartment"; purpose = "rent"; price = 400000
    state       = "Abuja"; city = "Abuja"; area = "Kubwa"
    address     = "Phase 4, Kubwa, Abuja"
    image_url   = "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800"
    features    = @("1 Bedroom","1 Bathroom","Sitting Room","Kitchen","Good Ventilation")
    latitude    = 9.1580; longitude = 7.3253
}

$p9 = @{
    title       = "Warehouse Industrial Space in Karu Layout"
    description = "2,000 sqm warehouse facility available for lease in Karu Industrial Layout. Equipped with heavy-duty roller shutters, 3-phase electricity, loading bay, security fencing, and office annex. Ideal for logistics and storage."
    type        = "warehouse"; purpose = "rent"; price = 8500000
    state       = "Nasarawa"; city = "Nasarawa"; area = "Karu"
    address     = "Industrial Layout Road, Karu, Nasarawa State"
    image_url   = "https://images.unsplash.com/photo-1553413077-190dd305871c?w=800"
    features    = @("2000 sqm","Loading Bay","3-Phase Power","Office Annex","Security Fencing","Roller Shutters")
    latitude    = 8.9883; longitude = 7.5740
}

$p10 = @{
    title       = "Serviced 2 Bedroom Apartment in Garki"
    description = "Fully serviced 2-bedroom apartment in Garki Area 2. Includes cleaning service, 24-hour power, security, fiber internet, and a shared gym. Tastefully furnished. Suitable for short and long-term stays."
    type        = "apartment"; purpose = "shortlet"; price = 180000
    state       = "Abuja"; city = "Abuja"; area = "Garki"
    address     = "Area 2, Garki, Abuja"
    image_url   = "https://images.unsplash.com/photo-1554995207-c18c203602cb?w=800"
    features    = @("2 Bedrooms","2 Bathrooms","Fully Furnished","24-Hr Power","Fiber Internet","Shared Gym","Cleaning Service")
    latitude    = 9.0390; longitude = 7.4720
}

$allProperties = @($p1, $p2, $p3, $p4, $p5, $p6, $p7, $p8, $p9, $p10)
$publishedProperties = 0

foreach ($prop in $allProperties) {
    $body = @{
        title       = $prop.title
        description = $prop.description
        type        = $prop.type
        purpose     = $prop.purpose
        price       = $prop.price
        state       = $prop.state
        city        = $prop.city
        area        = $prop.area
        address     = $prop.address
        image_url   = $prop.image_url
        features    = $prop.features
        latitude    = $prop.latitude
        longitude   = $prop.longitude
    }

    $resp = Invoke-Api -Method POST -Endpoint "/properties" -Body $body -UserId $USER_ID
    if ($resp -and $resp.property_id) {
        $publishedProperties++
        Write-Host "  [$publishedProperties/10] PUBLISHED: $($prop.title) (ID: $($resp.property_id))" -ForegroundColor Green
    } else {
        Write-Host "  FAILED: $($prop.title)" -ForegroundColor Red
    }
    Start-Sleep -Milliseconds 400
}

# ---- STEP 4: PUBLISH 10 SERVICES --------------------------
Write-Host ""
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host " STEP 4: Publishing 10 Services" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan

$s1 = @{
    title       = "Professional Home Cleaning Service"
    description = "Thorough home cleaning across Abuja using eco-friendly products. Deep-clean includes bathrooms, kitchens, living areas, and bedrooms. Weekly, bi-weekly, and one-off packages available."
    category    = "Cleaning Services"
    price_range = "NGN 15000 to 50000 per session"
    location    = "Abuja"
    image_url   = "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800"
}

$s2 = @{
    title       = "Emergency Plumbing and Pipe Repair"
    description = "Fast-response plumbing services 24/7 across Abuja. Services include leaking pipes, blocked drains, burst pipes, water heater installation, bathroom fittings, and full plumbing for new buildings."
    category    = "Plumbing and Repairs"
    price_range = "NGN 10000 to 80000"
    location    = "Abuja, FCT"
    image_url   = "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800"
}

$s3 = @{
    title       = "Certified Electrical Installations and Repairs"
    description = "NEMSA-certified electricians providing safe electrical services. We handle wiring, panel upgrades, generator connections, security lighting, inverter installation, and fault detection for homes and businesses."
    category    = "Electrical Services"
    price_range = "NGN 20000 to 150000"
    location    = "Abuja and Environs"
    image_url   = "https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=800"
}

$s4 = @{
    title       = "Interior Design and Space Transformation"
    description = "Award-winning interior designers transforming homes and offices across Abuja. From concept to completion: furniture selection, colour consulting, custom joinery, lighting design, and project management."
    category    = "Interior Design"
    price_range = "NGN 200000 to 5000000"
    location    = "Maitama, Wuse, Asokoro, Abuja"
    image_url   = "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800"
}

$s5 = @{
    title       = "24/7 Property Security Guards and CCTV"
    description = "Professional security solutions for residential estates and commercial properties. We provide trained guards, CCTV installation and monitoring, access control systems, alarm systems, and security risk assessments."
    category    = "Security Services"
    price_range = "NGN 150000 to 500000 per month"
    location    = "Abuja Wide"
    image_url   = "https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=800"
}

$s6 = @{
    title       = "Abuja House Moving and Relocation Services"
    description = "Stress-free house moving across Abuja and nationwide. Our team packs, loads, transports, and unpacks your belongings. We offer van to truck options plus insurance coverage for items during transit."
    category    = "Moving and Logistics"
    price_range = "NGN 50000 to 350000"
    location    = "Abuja and Nationwide"
    image_url   = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800"
}

$s7 = @{
    title       = "House Painting and Wall Renovation"
    description = "Expert painters delivering flawless interior and exterior painting across Abuja. We use premium weather-resistant paints, handle surface preparation, render repair, and texture coating for all property sizes."
    category    = "Painting and Renovation"
    price_range = "NGN 80000 to 500000"
    location    = "All of Abuja"
    image_url   = "https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=800"
}

$s8 = @{
    title       = "Professional Pest Control and Fumigation"
    description = "Effective pest control for homes, offices, and warehouses. We treat cockroaches, termites, rats, bedbugs, ants, and mosquitoes using WHO-approved chemicals. Available for residential and commercial fumigation."
    category    = "Pest Control"
    price_range = "NGN 25000 to 120000"
    location    = "Abuja"
    image_url   = "https://images.unsplash.com/photo-1601979031925-424e53b6caaa?w=800"
}

$s9 = @{
    title       = "Garden Design and Lawn Maintenance"
    description = "Transform your outdoor space with professional landscaping. We design gardens, install irrigation systems, lay artificial and natural turf, plant flower beds, and provide regular mowing and trimming services."
    category    = "Landscaping and Garden"
    price_range = "NGN 30000 to 200000"
    location    = "Abuja"
    image_url   = "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=800"
}

$s10 = @{
    title       = "Full Property Management Services"
    description = "Comprehensive property management for landlords and investors. We handle tenant sourcing, rent collection, maintenance coordination, property inspections, financial reporting, and legal compliance."
    category    = "Property Management"
    price_range = "10 percent of annual rent"
    location    = "Abuja"
    image_url   = "https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?w=800"
}

$allServices = @($s1, $s2, $s3, $s4, $s5, $s6, $s7, $s8, $s9, $s10)
$publishedServices = 0

foreach ($svc in $allServices) {
    $catId = Get-CatId $svc.category
    if ($catId -eq 0) {
        Write-Host "  [SKIP] $($svc.title) - no category available" -ForegroundColor Yellow
        continue
    }

    $body = @{
        title       = $svc.title
        description = $svc.description
        category_id = $catId
        price_range = $svc.price_range
        location    = $svc.location
        image_url   = $svc.image_url
    } | ConvertTo-Json -Depth 3

    $uri     = "$BASE_URL/services"
    $headers = @{ "X-API-Key" = $API_KEY; "Content-Type" = "application/json"; "X-User-ID" = $USER_ID }
    try {
        $resp = Invoke-RestMethod -Uri $uri -Method POST -Headers $headers -Body $body -ErrorAction Stop
        $publishedServices++
        Write-Host "  [$publishedServices/10] PUBLISHED: $($svc.title) (ID: $($resp.service_id))" -ForegroundColor Green
    } catch {
        $errMsg = $_.ErrorDetails.Message
        Write-Host "  FAILED: $($svc.title) — $($_.Exception.Message)" -ForegroundColor Red
        if ($errMsg) { Write-Host "          Detail: $errMsg" -ForegroundColor DarkRed }
    }
    Start-Sleep -Milliseconds 400
}

# ---- SUMMARY ----------------------------------------------
Write-Host ""
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host " DONE!" -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "  Properties published : $publishedProperties / 10" -ForegroundColor White
Write-Host "  Services published   : $publishedServices / 10" -ForegroundColor White
Write-Host ""
