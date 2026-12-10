/**
 * RentAbuja - Real Estate + Services Super App API
 * Compatible with Code Snippets plugin
 * Namespace: rentabuja/v1
 * 
 * Instructions:
 * 1. Add this as a new PHP snippet in your Code Snippets plugin
 * 2. Set it to run everywhere (or on front-end only)
 * 3. Activate the snippet
 */

// ============================================
// INITIALIZATION - Register all REST API routes
// ============================================

add_action('rest_api_init', 'rentabuja_api_init');

function rentabuja_api_init() {
    // Upgrade database schema for saved searches to support property bookmarking
    global $wpdb;
    $table_name = 'saved_searches';
    $column_exists = $wpdb->get_results("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '{$table_name}' AND COLUMN_NAME = 'property_id'");
    if (empty($column_exists)) {
        $wpdb->query("ALTER TABLE {$table_name} ADD COLUMN property_id bigint(20) unsigned default null AFTER user_id");
        $wpdb->query("ALTER TABLE {$table_name} ADD KEY property_id (property_id)");
    }

    // Upgrade database schema for saved searches to support service bookmarking
    $column_exists3 = $wpdb->get_results("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '{$table_name}' AND COLUMN_NAME = 'service_id'");
    if (empty($column_exists3)) {
        $wpdb->query("ALTER TABLE {$table_name} ADD COLUMN service_id bigint(20) unsigned default null AFTER property_id");
        $wpdb->query("ALTER TABLE {$table_name} ADD KEY service_id (service_id)");
    }

    // Upgrade database schema for inspection_properties to support schedule dates per property
    $table_name2 = 'inspection_properties';
    $column_exists2 = $wpdb->get_results("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '{$table_name2}' AND COLUMN_NAME = 'scheduled_date'");
    if (empty($column_exists2)) {
        $wpdb->query("ALTER TABLE {$table_name2} ADD COLUMN scheduled_date datetime default null AFTER property_id");
    }

    // Upgrade database schema for properties to support bedrooms, bathrooms, toilets
    $properties_table = 'properties';
    $bed_exists = $wpdb->get_results("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '{$properties_table}' AND COLUMN_NAME = 'bedrooms'");
    if (empty($bed_exists)) {
        $wpdb->query("ALTER TABLE {$properties_table} ADD COLUMN bedrooms int(11) NOT NULL default '0' AFTER image_url");
        $wpdb->query("ALTER TABLE {$properties_table} ADD COLUMN bathrooms int(11) NOT NULL default '0' AFTER bedrooms");
        $wpdb->query("ALTER TABLE {$properties_table} ADD COLUMN toilets int(11) NOT NULL default '0' AFTER bathrooms");
    }

    // ============ USERS ============
    register_rest_route('rentabuja/v1', '/users', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_all_users',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/users/(?P<id>\d+)', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_user',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/users/register', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_register_user',
    ));
    
    register_rest_route('rentabuja/v1', '/users/login', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_login_user',
    ));
    
    register_rest_route('rentabuja/v1', '/users/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_update_user',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/users/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_user',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/users/(?P<id>\d+)/verify', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_verify_user',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    // User Bank Accounts
    register_rest_route('rentabuja/v1', '/users/(?P<user_id>\d+)/bank-accounts', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_user_bank_accounts',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/bank-accounts', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_bank_account',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/bank-accounts/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_update_bank_account',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/bank-accounts/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_bank_account',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    // ============ PROPERTIES ============
    register_rest_route('rentabuja/v1', '/properties', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_properties',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/properties/(?P<id>\d+)', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_property',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/properties', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_property',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/properties/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_update_property',
        'permission_callback' => 'rentabuja_check_ownership_or_admin',
    ));
    
    register_rest_route('rentabuja/v1', '/properties/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_property',
        'permission_callback' => 'rentabuja_check_ownership_or_admin',
    ));
    
    register_rest_route('rentabuja/v1', '/properties/(?P<id>\d+)/verify', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_verify_property',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/properties/featured', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_featured_properties',
        'permission_callback' => '__return_true',
    ));
    
    // Property Features
    register_rest_route('rentabuja/v1', '/properties/(?P<property_id>\d+)/features', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_property_features',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/property-features', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_add_property_feature',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/property-features/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_property_feature',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    // Property Images
    register_rest_route('rentabuja/v1', '/properties/(?P<property_id>\d+)/images', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_property_images',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/property-images', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_add_property_image',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/property-images/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_property_image',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    // Property Videos
    register_rest_route('rentabuja/v1', '/properties/(?P<property_id>\d+)/videos', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_property_videos',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/property-videos', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_add_property_video',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/property-videos/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_property_video',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    // ============ SERVICE CATEGORIES ============
    register_rest_route('rentabuja/v1', '/service-categories', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_service_categories',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/service-categories/(?P<id>\d+)', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_service_category',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/service-categories', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_service_category',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/service-categories/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_update_service_category',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/service-categories/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_service_category',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    // ============ SERVICES ============
    register_rest_route('rentabuja/v1', '/services', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_services',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/services/(?P<id>\d+)', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_service',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/services', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_service',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/services/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_update_service',
        'permission_callback' => 'rentabuja_check_service_ownership_or_admin',
    ));
    
    register_rest_route('rentabuja/v1', '/services/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_service',
        'permission_callback' => 'rentabuja_check_service_ownership_or_admin',
    ));
    
    register_rest_route('rentabuja/v1', '/services/(?P<id>\d+)/verify', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_verify_service',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    // ============ SERVICE BOOKINGS ============
    register_rest_route('rentabuja/v1', '/service-bookings', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_service_bookings',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/service-bookings/(?P<id>\d+)', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_service_booking',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/service-bookings', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_service_booking',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/service-bookings/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_update_service_booking',
        'permission_callback' => 'rentabuja_check_booking_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/service-bookings/(?P<id>\d+)/cancel', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_cancel_service_booking',
        'permission_callback' => 'rentabuja_check_booking_permissions',
    ));
    
    // ============ INSPECTION BOOKINGS ============
    register_rest_route('rentabuja/v1', '/inspection-bookings', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_inspection_bookings',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/inspection-bookings/(?P<id>\d+)', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_inspection_booking',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/inspection-bookings', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_inspection_booking',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/inspection-bookings/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_update_inspection_booking',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/inspection-bookings/(?P<id>\d+)/properties', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_inspection_properties',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/inspection-properties', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_add_inspection_property',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/inspection-properties/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_remove_inspection_property',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    // ============ CHAT SYSTEM ============
    register_rest_route('rentabuja/v1', '/conversations', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_user_conversations',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/conversations', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_conversation',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/conversations/(?P<id>\d+)', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_conversation',
        'permission_callback' => 'rentabuja_check_conversation_access',
    ));
    
    register_rest_route('rentabuja/v1', '/conversations/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_conversation',
        'permission_callback' => 'rentabuja_check_conversation_access',
    ));
    
    register_rest_route('rentabuja/v1', '/conversations/(?P<id>\d+)/messages', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_conversation_messages',
        'permission_callback' => 'rentabuja_check_conversation_access',
    ));
    
    register_rest_route('rentabuja/v1', '/messages', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_send_message',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    // ============ REVIEWS ============
    register_rest_route('rentabuja/v1', '/reviews', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_reviews',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/users/(?P<user_id>\d+)/reviews', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_user_reviews',
        'permission_callback' => '__return_true',
    ));
    
    register_rest_route('rentabuja/v1', '/reviews', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_review',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/reviews/(?P<id>\d+)', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_update_review',
        'permission_callback' => 'rentabuja_check_review_ownership',
    ));
    
    register_rest_route('rentabuja/v1', '/reviews/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_review',
        'permission_callback' => 'rentabuja_check_review_ownership',
    ));
    
    // ============ NOTIFICATIONS ============
    register_rest_route('rentabuja/v1', '/notifications', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_notifications',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/notifications/(?P<id>\d+)/read', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_mark_notification_read',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/notifications/read-all', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_mark_all_notifications_read',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/notifications', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_notification',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    // ============ SAVED SEARCHES ============
    register_rest_route('rentabuja/v1', '/saved-searches', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_saved_searches',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/saved-searches', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_save_search',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/saved-searches/(?P<id>\d+)', array(
        'methods' => 'DELETE',
        'callback' => 'rentabuja_delete_saved_search',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    // ============ WALLET & PAYMENTS ============
    register_rest_route('rentabuja/v1', '/wallet', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_wallet',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/wallet/fund', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_fund_wallet',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/transactions', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_transactions',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/payments', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_payments',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/payments', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_payment',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/payments/(?P<reference>[a-zA-Z0-9]+)/verify', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_verify_payment',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/withdrawals', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_withdrawals',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/withdrawals', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_request_withdrawal',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/withdrawals/(?P<id>\d+)/process', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_process_withdrawal',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    // ============ BOOSTS & SUBSCRIPTIONS ============
    register_rest_route('rentabuja/v1', '/listing-boosts', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_listing_boosts',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/properties/(?P<property_id>\d+)/boost', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_boost_listing',
        'permission_callback' => 'rentabuja_check_ownership_or_admin',
    ));
    
    register_rest_route('rentabuja/v1', '/subscriptions', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_subscriptions',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/subscriptions', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_create_subscription',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    register_rest_route('rentabuja/v1', '/subscriptions/(?P<id>\d+)/cancel', array(
        'methods' => 'POST',
        'callback' => 'rentabuja_cancel_subscription',
        'permission_callback' => 'rentabuja_check_permissions',
    ));
    
    // ============ DASHBOARD STATS (Admin) ============
    register_rest_route('rentabuja/v1', '/admin/stats', array(
        'methods' => 'GET',
        'callback' => 'rentabuja_get_admin_stats',
        'permission_callback' => 'rentabuja_check_admin_permissions',
    ));
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Retrieve an HTTP header case-insensitively with fallbacks
 */
function rentabuja_get_header($header_name) {
    $headers = function_exists('getallheaders') ? getallheaders() : array();
    
    // Check in getallheaders case-insensitively
    foreach ($headers as $key => $value) {
        if (strcasecmp($key, $header_name) === 0) {
            return $value;
        }
    }
    
    // Fallback to $_SERVER (Apache/Nginx/IIS maps custom headers to HTTP_UPPERCASE_SNAKE_CASE)
    $server_key = 'HTTP_' . strtoupper(str_replace('-', '_', $header_name));
    if (isset($_SERVER[$server_key])) {
        return $_SERVER[$server_key];
    }
    
    return '';
}

/**
 * Validate API Key
 */
function rentabuja_validate_api_key($api_key) {
    if (!defined('RENTABUJA_API_KEY')) {
        return false;
    }
    return $api_key === constant('RENTABUJA_API_KEY');
}

/**
 * Check if user is logged in (basic authentication)
 */
function rentabuja_is_user_logged_in() {
    $api_key = rentabuja_get_header('X-API-Key');
    if (!empty($api_key) && rentabuja_validate_api_key($api_key)) {
        return true;
    }
    return false;
}

/**
 * Get current user ID
 */
function rentabuja_get_current_user_id() {
    $api_key = rentabuja_get_header('X-API-Key');
    if (!empty($api_key) && rentabuja_validate_api_key($api_key)) {
        // For API key auth, get user ID from header
        $user_id = (int) rentabuja_get_header('X-User-ID');
        if ($user_id > 0) {
            return $user_id;
        }
    }
    return 0;
}

/**
 * Check if user is admin
 */
function rentabuja_is_admin() {
    $user_id = rentabuja_get_current_user_id();
    if ($user_id == 0) return false;
    return user_can($user_id, 'administrator');
}

/**
 * Permission callback - check if user has permission
 */
function rentabuja_check_permissions() {
    if (!rentabuja_is_user_logged_in()) {
        return new WP_Error('rest_forbidden', 'You must be logged in', array('status' => 401));
    }
    return true;
}

/**
 * Permission callback - check if user is admin
 */
function rentabuja_check_admin_permissions() {
    if (!rentabuja_is_user_logged_in()) {
        return new WP_Error('rest_forbidden', 'You must be logged in', array('status' => 401));
    }
    if (!rentabuja_is_admin()) {
        return new WP_Error('rest_forbidden', 'Admin access required', array('status' => 403));
    }
    return true;
}

/**
 * Check if user owns the property or is admin
 */
function rentabuja_check_ownership_or_admin($request) {
    global $wpdb;
    
    if (!rentabuja_is_user_logged_in()) {
        return new WP_Error('rest_forbidden', 'You must be logged in', array('status' => 401));
    }
    
    $user_id = rentabuja_get_current_user_id();
    if (rentabuja_is_admin()) {
        return true;
    }
    
    $property_id = (int)$request['id'];
    $property = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM properties WHERE id = %d AND is_deleted = 0",
        $property_id
    ));
    
    if (!$property || $property->user_id != $user_id) {
        return new WP_Error('rest_forbidden', 'You do not own this property', array('status' => 403));
    }
    
    return true;
}

/**
 * Check if user owns the service or is admin
 */
function rentabuja_check_service_ownership_or_admin($request) {
    global $wpdb;
    
    if (!rentabuja_is_user_logged_in()) {
        return new WP_Error('rest_forbidden', 'You must be logged in', array('status' => 401));
    }
    
    $user_id = rentabuja_get_current_user_id();
    if (rentabuja_is_admin()) {
        return true;
    }
    
    $service_id = (int)$request['id'];
    $service = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM services WHERE id = %d AND is_deleted = 0",
        $service_id
    ));
    
    if (!$service || $service->user_id != $user_id) {
        return new WP_Error('rest_forbidden', 'You do not own this service', array('status' => 403));
    }
    
    return true;
}

/**
 * Check booking permissions
 */
function rentabuja_check_booking_permissions($request) {
    global $wpdb;
    
    if (!rentabuja_is_user_logged_in()) {
        return new WP_Error('rest_forbidden', 'You must be logged in', array('status' => 401));
    }
    
    $user_id = rentabuja_get_current_user_id();
    if (rentabuja_is_admin()) {
        return true;
    }
    
    $booking_id = (int)$request['id'];
    $booking = $wpdb->get_row($wpdb->prepare(
        "SELECT sb.user_id, s.user_id as provider_id 
         FROM service_bookings sb
         LEFT JOIN services s ON sb.service_id = s.id
         WHERE sb.id = %d AND sb.is_deleted = 0",
        $booking_id
    ));
    
    if (!$booking || ($booking->user_id != $user_id && $booking->provider_id != $user_id)) {
        return new WP_Error('rest_forbidden', 'You do not own this booking', array('status' => 403));
    }
    
    return true;
}

/**
 * Check conversation access
 */
function rentabuja_check_conversation_access($request) {
    global $wpdb;
    
    if (!rentabuja_is_user_logged_in()) {
        return new WP_Error('rest_forbidden', 'You must be logged in', array('status' => 401));
    }
    
    $user_id = rentabuja_get_current_user_id();
    if (rentabuja_is_admin()) {
        return true;
    }
    
    $conversation_id = (int)$request['id'];
    $participant = $wpdb->get_row($wpdb->prepare(
        "SELECT id FROM conversation_participants WHERE conversation_id = %d AND user_id = %d AND is_deleted = 0",
        $conversation_id, $user_id
    ));
    
    if (!$participant) {
        return new WP_Error('rest_forbidden', 'You are not a participant in this conversation', array('status' => 403));
    }
    
    return true;
}

/**
 * Check review ownership
 */
function rentabuja_check_review_ownership($request) {
    global $wpdb;
    
    if (!rentabuja_is_user_logged_in()) {
        return new WP_Error('rest_forbidden', 'You must be logged in', array('status' => 401));
    }
    
    $user_id = rentabuja_get_current_user_id();
    if (rentabuja_is_admin()) {
        return true;
    }
    
    $review_id = (int)$request['id'];
    $review = $wpdb->get_row($wpdb->prepare(
        "SELECT reviewer_id FROM reviews WHERE id = %d AND is_deleted = 0",
        $review_id
    ));
    
    if (!$review || $review->reviewer_id != $user_id) {
        return new WP_Error('rest_forbidden', 'You do not own this review', array('status' => 403));
    }
    
    return true;
}

/**
 * Apply rate limiting
 */
function rentabuja_apply_rate_limit() {
    $user_id = rentabuja_get_current_user_id();
    if ($user_id == 0) {
        $user_id = 'anonymous';
    }
    
    $transient_key = "rentabuja_rate_limit_{$user_id}";
    $request_count = (int) get_transient($transient_key);
    
    if ($request_count >= 100) {
        return false;
    }
    
    set_transient($transient_key, $request_count + 1, 60);
    return true;
}

/**
 * Handle file upload
 */
function rentabuja_handle_file_upload($file) {
    if (!function_exists('wp_handle_upload')) {
        require_once(ABSPATH . 'wp-admin/includes/file.php');
    }
    
    $upload_overrides = array('test_form' => false);
    $movefile = wp_handle_upload($file, $upload_overrides);
    
    if ($movefile && !isset($movefile['error'])) {
        return $movefile['url'];
    }
    
    return new WP_Error('upload_error', $movefile['error']);
}

// ============================================
// USERS ENDPOINTS
// ============================================

/**
 * Get all users (admin only)
 */
function rentabuja_get_all_users($request) {
    global $wpdb;
    
    if (!rentabuja_apply_rate_limit()) {
        return new WP_REST_Response(array('message' => 'Too many requests'), 429);
    }
    
    $page = (int) $request->get_param('page') ?: 1;
    $limit = (int) $request->get_param('limit') ?: 20;
    $offset = ($page - 1) * $limit;
    $role = sanitize_text_field($request->get_param('role'));
    $search = sanitize_text_field($request->get_param('search'));
    
    $where = "is_deleted = 0";
    if ($role) {
        $where .= $wpdb->prepare(" AND role = %s", $role);
    }
    if ($search) {
        $where .= $wpdb->prepare(" AND (full_name LIKE %s OR email LIKE %s OR phone LIKE %s)", 
            '%' . $wpdb->esc_like($search) . '%',
            '%' . $wpdb->esc_like($search) . '%',
            '%' . $wpdb->esc_like($search) . '%'
        );
    }
    
    $total = $wpdb->get_var("SELECT COUNT(*) FROM users WHERE $where");
    $users = $wpdb->get_results($wpdb->prepare(
        "SELECT id, full_name, first_name, last_name, email, phone, role, profile_image, is_verified, verification_level, created_at 
         FROM users WHERE $where LIMIT %d OFFSET %d",
        $limit, $offset
    ), ARRAY_A);
    
    return new WP_REST_Response(array(
        'users' => $users,
        'total' => (int)$total,
        'page' => $page,
        'total_pages' => ceil($total / $limit)
    ), 200);
}

/**
 * Get single user
 */
function rentabuja_get_user($request) {
    global $wpdb;
    
    if (!rentabuja_apply_rate_limit()) {
        return new WP_REST_Response(array('message' => 'Too many requests'), 429);
    }
    
    $user_id = (int) $request['id'];
    $current_user_id = rentabuja_get_current_user_id();
    
    // Only allow users to view their own profile unless admin
    if ($user_id != $current_user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only view your own profile'), 403);
    }
    
    $user = $wpdb->get_row($wpdb->prepare(
        "SELECT id, full_name, first_name, last_name, email, phone, role, profile_image, is_verified, verification_level, nin, cac_number, face_verified, created_at 
         FROM users WHERE id = %d AND is_deleted = 0",
        $user_id
    ), ARRAY_A);
    
    if (!$user) {
        return new WP_REST_Response(array('message' => 'User not found'), 404);
    }
    
    // Clear out any invalid local file URIs stored in the database
    if (!empty($user['profile_image']) && (strpos($user['profile_image'], 'file://') === 0 || strpos($user['profile_image'], 'content://') === 0)) {
        $user['profile_image'] = '';
    }
    
    // Get average rating
    $avg_rating = $wpdb->get_var($wpdb->prepare(
        "SELECT AVG(rating) FROM reviews WHERE target_user_id = %d AND is_deleted = 0",
        $user_id
    ));
    $user['average_rating'] = $avg_rating ? round((float)$avg_rating, 1) : 0;
    
    // Get review count
    $user['review_count'] = (int)$wpdb->get_var($wpdb->prepare(
        "SELECT COUNT(*) FROM reviews WHERE target_user_id = %d AND is_deleted = 0",
        $user_id
    ));
    
    return new WP_REST_Response($user, 200);
}

/**
 * Register new user
 */
function rentabuja_register_user($request) {
    global $wpdb;
    
    if (!rentabuja_apply_rate_limit()) {
        return new WP_REST_Response(array('message' => 'Too many requests'), 429);
    }
    
    $full_name = sanitize_text_field($request->get_param('full_name'));
    $first_name = sanitize_text_field($request->get_param('first_name'));
    $last_name = sanitize_text_field($request->get_param('last_name'));
    $email = sanitize_email($request->get_param('email'));
    $phone = sanitize_text_field($request->get_param('phone'));
    $password = $request->get_param('password');
    $role = sanitize_text_field($request->get_param('role')) ?: 'buyer';
    
    // Validate required fields
    if (!$email || !$password) {
        return new WP_REST_Response(array('message' => 'Email and password are required'), 400);
    }
    
    if (!is_email($email)) {
        return new WP_REST_Response(array('message' => 'Invalid email format'), 400);
    }
    
    // Check if user exists
    $existing = $wpdb->get_var($wpdb->prepare("SELECT id FROM users WHERE email = %s", $email));
    if ($existing) {
        return new WP_REST_Response(array('message' => 'Email already registered'), 400);
    }
    
    if ($phone) {
        $existing_phone = $wpdb->get_var($wpdb->prepare("SELECT id FROM users WHERE phone = %s", $phone));
        if ($existing_phone) {
            return new WP_REST_Response(array('message' => 'Phone number already registered'), 400);
        }
    }
    
    // Hash password
    $hashed_password = wp_hash_password($password);
    
    // Create WordPress user
    $user_login = sanitize_user(explode('@', $email)[0]);
    $original_login = $user_login;
    $counter = 1;
    while (username_exists($user_login)) {
        $user_login = $original_login . $counter;
        $counter++;
    }
    
    $wp_user_data = array(
        'user_login' => $user_login,
        'user_email' => $email,
        'user_pass' => $password,
        'first_name' => $first_name,
        'last_name' => $last_name,
        'display_name' => $full_name ?: $first_name . ' ' . $last_name,
        'role' => $role
    );
    
    $wp_user_id = wp_insert_user($wp_user_data);
    if (is_wp_error($wp_user_id)) {
        return new WP_REST_Response(array('message' => 'Error creating user: ' . $wp_user_id->get_error_message()), 500);
    }
    
    // Insert into custom users table
    $user_data = array(
        'full_name' => $full_name ?: $first_name . ' ' . $last_name,
        'first_name' => $first_name,
        'last_name' => $last_name,
        'email' => $email,
        'phone' => $phone,
        'password' => $hashed_password,
        'role' => $role,
        'created_at' => current_time('mysql'),
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('users', $user_data);
    $user_id = $wpdb->insert_id;
    
    // Create wallet for user
    $wpdb->insert('wallets', array(
        'user_id' => $user_id,
        'balance' => 0,
        'created_at' => current_time('mysql'),
        'updated_at' => current_time('mysql'),
    ));
    
    // Generate session token
    $session_token = wp_hash($user_id . $email . time());
    
    return new WP_REST_Response(array(
        'message' => 'User registered successfully',
        'user' => array(
            'id' => (int)$user_id,
            'username' => sanitize_user(explode('@', $email)[0]),
            'email' => $email,
            'full_name' => $user_data['full_name'],
            'phone' => $phone,
            'role' => $role,
            'wallet_balance' => 0.0,
            'verification_status' => 'unverified'
        ),
        'token' => $session_token
    ), 201);
}

/**
 * Login user
 */
function rentabuja_login_user($request) {
    global $wpdb;
    
    if (!rentabuja_apply_rate_limit()) {
        return new WP_REST_Response(array('message' => 'Too many requests'), 429);
    }
    
    $email = sanitize_email($request->get_param('email'));
    $phone = sanitize_text_field($request->get_param('phone'));
    $password = $request->get_param('password');
    
    if (!$password) {
        return new WP_REST_Response(array('message' => 'Password is required'), 400);
    }
    
    // Find user by email or phone
    $user = null;
    if ($email) {
        $user = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM users WHERE email = %s AND is_deleted = 0",
            $email
        ), ARRAY_A);
    } elseif ($phone) {
        $user = $wpdb->get_row($wpdb->prepare(
            "SELECT * FROM users WHERE phone = %s AND is_deleted = 0",
            $phone
        ), ARRAY_A);
    } else {
        return new WP_REST_Response(array('message' => 'Email or phone is required'), 400);
    }
    
    if (!$user) {
        return new WP_REST_Response(array('message' => 'Invalid credentials'), 401);
    }
    
    // Verify password
    if (!wp_check_password($password, $user['password'])) {
        return new WP_REST_Response(array('message' => 'Invalid credentials'), 401);
    }
    
    // Clear out any invalid local file URIs stored in the database
    if (!empty($user['profile_image']) && (strpos($user['profile_image'], 'file://') === 0 || strpos($user['profile_image'], 'content://') === 0)) {
        $user['profile_image'] = '';
    }
    
    // Generate session token (simple token, not JWT)
    $session_token = wp_hash($user['id'] . $user['email'] . time());
    
    // Get wallet balance
    $wallet_balance = $wpdb->get_var($wpdb->prepare(
        "SELECT balance FROM wallets WHERE user_id = %d AND is_deleted = 0",
        $user['id']
    )) ?: 0.0;
    
    // Validate API Key sent in headers
    $api_key = rentabuja_get_header('X-API-Key');
    $api_key_valid = !empty($api_key) && rentabuja_validate_api_key($api_key);
    $backend_expected_key = defined('RENTABUJA_API_KEY') ? constant('RENTABUJA_API_KEY') : 'NOT_DEFINED';
    
    return new WP_REST_Response(array(
        'message' => 'Login successful',
        'user' => array(
            'id' => (int)$user['id'],
            'username' => sanitize_user(explode('@', $user['email'])[0]),
            'email' => $user['email'],
            'full_name' => $user['full_name'],
            'phone' => $user['phone'],
            'role' => $user['role'],
            'wallet_balance' => (float)$wallet_balance,
            'verification_status' => $user['is_verified'] ? 'verified' : 'unverified',
            'profile_image' => $user['profile_image'] ?: ''
        ),
        'token' => $session_token,
        'api_key_valid' => $api_key_valid,
        'sent_api_key' => $api_key,
        'backend_api_key' => $backend_expected_key
    ), 200);
}

/**
 * Update user
 */
function rentabuja_update_user($request) {
    global $wpdb;
    
    if (!rentabuja_apply_rate_limit()) {
        return new WP_REST_Response(array('message' => 'Too many requests'), 429);
    }
    
    $user_id = (int)$request['id'];
    $current_user_id = rentabuja_get_current_user_id();
    
    if ($user_id != $current_user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only update your own profile'), 403);
    }
    
    $user = $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM users WHERE id = %d AND is_deleted = 0",
        $user_id
    ), ARRAY_A);
    
    if (!$user) {
        return new WP_REST_Response(array('message' => 'User not found'), 404);
    }
    
    $update_data = array();
    $fields = array('full_name', 'first_name', 'last_name', 'phone', 'profile_image', 'nin', 'cac_number', 'role');
    
    foreach ($fields as $field) {
        $value = $request->get_param($field);
        if ($value !== null) {
            if ($field === 'profile_image') {
                // Ignore local file URIs (file://, content://) sent as text parameters
                if (empty($value)) {
                    $update_data['profile_image'] = '';
                } elseif (strpos($value, 'http://') === 0 || strpos($value, 'https://') === 0) {
                    $update_data['profile_image'] = sanitize_url($value);
                }
            } else {
                $update_data[$field] = sanitize_text_field($value);
            }
        }
    }

    // Handle profile image file upload if provided
    $files = $request->get_file_params();
    if (!empty($files['profile_image'])) {
        $upload_result = rentabuja_handle_file_upload($files['profile_image']);
        if (is_wp_error($upload_result)) {
            return new WP_REST_Response(array('message' => $upload_result->get_error_message()), 400);
        }
        $update_data['profile_image'] = $upload_result;
    }

    // If role is being updated, also set the role in WordPress
    if (isset($update_data['role'])) {
        $wp_user = get_user_by('email', $user['email']);
        if ($wp_user) {
            $wp_user->set_role($update_data['role']);
        }
    }
    
    // Handle password update
    $password = $request->get_param('password');
    if ($password) {
        $update_data['password'] = wp_hash_password($password);
    }
    
    if (empty($update_data)) {
        return new WP_REST_Response(array('message' => 'No fields to update'), 400);
    }
    
    $update_data['updated_at'] = current_time('mysql');
    
    $updated = $wpdb->update('users', $update_data, array('id' => $user_id));
    
    if ($updated === false) {
        return new WP_REST_Response(array('message' => 'Failed to update user'), 500);
    }
    
    // Retrieve the current profile image URL from the database to return to the client
    $profile_image = $wpdb->get_var($wpdb->prepare(
        "SELECT profile_image FROM users WHERE id = %d",
        $user_id
    )) ?: '';
    
    return new WP_REST_Response(array(
        'message' => 'User updated successfully',
        'profile_image' => $profile_image
    ), 200);
}

/**
 * Delete user (soft delete)
 */
function rentabuja_delete_user($request) {
    global $wpdb;
    
    $user_id = (int)$request['id'];
    
    $updated = $wpdb->update('users', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => rentabuja_get_current_user_id()
    ), array('id' => $user_id));
    
    if ($updated === false) {
        return new WP_REST_Response(array('message' => 'Failed to delete user'), 500);
    }
    
    return new WP_REST_Response(array('message' => 'User deleted successfully'), 200);
}

/**
 * Verify user (admin)
 */
function rentabuja_verify_user($request) {
    global $wpdb;
    
    $user_id = (int)$request['id'];
    $current_user_id = rentabuja_get_current_user_id();
    
    // Only allow users to verify their own profile unless admin
    if ($user_id != $current_user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only verify your own profile'), 403);
    }
    
    $verification_level = sanitize_text_field($request->get_param('verification_level'));
    $nin = sanitize_text_field($request->get_param('nin'));
    $face_verified = (int)$request->get_param('face_verified');
    $role = sanitize_text_field($request->get_param('role'));
    
    $update_data = array(
        'is_verified' => 1,
        'updated_at' => current_time('mysql'),
        'updated_by' => rentabuja_get_current_user_id()
    );
    
    if ($verification_level) {
        $update_data['verification_level'] = $verification_level;
    }
    if ($nin) {
        $update_data['nin'] = $nin;
    }
    if ($face_verified !== null) {
        $update_data['face_verified'] = $face_verified;
    }
    if ($role) {
        $update_data['role'] = $role;
        // Also update WP role
        $user_email = $wpdb->get_var($wpdb->prepare("SELECT email FROM users WHERE id = %d", $user_id));
        if ($user_email) {
            $wp_user = get_user_by('email', $user_email);
            if ($wp_user) {
                $wp_user->set_role($role);
            }
        }
    }
    
    $updated = $wpdb->update('users', $update_data, array('id' => $user_id));
    
    if ($updated === false) {
        return new WP_REST_Response(array('message' => 'Failed to verify user'), 500);
    }
    
    return new WP_REST_Response(array('message' => 'User verified successfully'), 200);
}

// ============================================
// USER BANK ACCOUNTS ENDPOINTS
// ============================================

/**
 * Get user bank accounts
 */
function rentabuja_get_user_bank_accounts($request) {
    global $wpdb;
    
    $user_id = (int)$request['user_id'];
    $current_user_id = rentabuja_get_current_user_id();
    
    if ($user_id != $current_user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only view your own bank accounts'), 403);
    }
    
    $accounts = $wpdb->get_results($wpdb->prepare(
        "SELECT id, bank_name, account_number, account_name, created_at 
         FROM user_bank_accounts WHERE user_id = %d AND is_deleted = 0",
        $user_id
    ), ARRAY_A);
    
    return new WP_REST_Response($accounts, 200);
}

/**
 * Create bank account
 */
function rentabuja_create_bank_account($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $bank_name = sanitize_text_field($request->get_param('bank_name'));
    $account_number = sanitize_text_field($request->get_param('account_number'));
    $account_name = sanitize_text_field($request->get_param('account_name'));
    
    if (!$bank_name || !$account_number || !$account_name) {
        return new WP_REST_Response(array('message' => 'Bank name, account number, and account name are required'), 400);
    }
    
    $data = array(
        'user_id' => $user_id,
        'bank_name' => $bank_name,
        'account_number' => $account_number,
        'account_name' => $account_name,
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('user_bank_accounts', $data);
    $account_id = $wpdb->insert_id;
    
    return new WP_REST_Response(array(
        'message' => 'Bank account added successfully',
        'account_id' => $account_id
    ), 201);
}

/**
 * Update bank account
 */
function rentabuja_update_bank_account($request) {
    global $wpdb;
    
    $account_id = (int)$request['id'];
    $current_user_id = rentabuja_get_current_user_id();
    
    $account = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM user_bank_accounts WHERE id = %d AND is_deleted = 0",
        $account_id
    ));
    
    if (!$account) {
        return new WP_REST_Response(array('message' => 'Bank account not found'), 404);
    }
    
    if ($account->user_id != $current_user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only update your own bank accounts'), 403);
    }
    
    $update_data = array();
    $fields = array('bank_name', 'account_number', 'account_name');
    
    foreach ($fields as $field) {
        $value = $request->get_param($field);
        if ($value !== null) {
            $update_data[$field] = sanitize_text_field($value);
        }
    }
    
    if (empty($update_data)) {
        return new WP_REST_Response(array('message' => 'No fields to update'), 400);
    }
    
    $update_data['updated_at'] = current_time('mysql');
    $update_data['updated_by'] = $current_user_id;
    
    $wpdb->update('user_bank_accounts', $update_data, array('id' => $account_id));
    
    return new WP_REST_Response(array('message' => 'Bank account updated successfully'), 200);
}

/**
 * Delete bank account
 */
function rentabuja_delete_bank_account($request) {
    global $wpdb;
    
    $account_id = (int)$request['id'];
    $current_user_id = rentabuja_get_current_user_id();
    
    $account = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM user_bank_accounts WHERE id = %d AND is_deleted = 0",
        $account_id
    ));
    
    if (!$account) {
        return new WP_REST_Response(array('message' => 'Bank account not found'), 404);
    }
    
    if ($account->user_id != $current_user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only delete your own bank accounts'), 403);
    }
    
    $wpdb->update('user_bank_accounts', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => $current_user_id
    ), array('id' => $account_id));
    
    return new WP_REST_Response(array('message' => 'Bank account deleted successfully'), 200);
}

// ============================================
// PROPERTIES ENDPOINTS
// ============================================

/**
 * Get all properties (with filters)
 */
function rentabuja_get_properties($request) {
    global $wpdb;
    
    if (!rentabuja_apply_rate_limit()) {
        return new WP_REST_Response(array('message' => 'Too many requests'), 429);
    }
    
    $page = (int) $request->get_param('page') ?: 1;
    $limit = (int) $request->get_param('limit') ?: 20;
    $offset = ($page - 1) * $limit;
    
    // Filters
    $type = sanitize_text_field($request->get_param('type'));
    $purpose = sanitize_text_field($request->get_param('purpose'));
    $state = sanitize_text_field($request->get_param('state'));
    $city = sanitize_text_field($request->get_param('city'));
    $area = sanitize_text_field($request->get_param('area'));
    $min_price = (float) $request->get_param('min_price');
    $max_price = (float) $request->get_param('max_price');
    $is_featured = (int) $request->get_param('is_featured');
    $search = sanitize_text_field($request->get_param('search'));
    $user_id = (int) $request->get_param('user_id');
    
    $where = "p.is_deleted = 0";
    
    if ($type) {
        $where .= $wpdb->prepare(" AND p.type = %s", $type);
    }
    if ($purpose) {
        $where .= $wpdb->prepare(" AND p.purpose = %s", $purpose);
    }
    if ($state) {
        $where .= $wpdb->prepare(" AND p.state = %s", $state);
    }
    if ($city) {
        $where .= $wpdb->prepare(" AND p.city = %s", $city);
    }
    if ($area) {
        $where .= $wpdb->prepare(" AND p.area = %s", $area);
    }
    if ($min_price > 0) {
        $where .= $wpdb->prepare(" AND p.price >= %f", $min_price);
    }
    if ($max_price > 0) {
        $where .= $wpdb->prepare(" AND p.price <= %f", $max_price);
    }
    if ($is_featured) {
        $where .= " AND p.is_featured = 1";
    }
    if ($user_id) {
        $where .= $wpdb->prepare(" AND p.user_id = %d", $user_id);
    }
    if ($search) {
        $where .= $wpdb->prepare(" AND (p.title LIKE %s OR p.description LIKE %s OR p.address LIKE %s)", 
            '%' . $wpdb->esc_like($search) . '%',
            '%' . $wpdb->esc_like($search) . '%',
            '%' . $wpdb->esc_like($search) . '%'
        );
    }
    
    // Count total
    $total = $wpdb->get_var("SELECT COUNT(*) FROM properties p WHERE $where");
    
    // Get properties
    $properties = $wpdb->get_results($wpdb->prepare(
        "SELECT p.*, u.full_name as owner_name, u.profile_image as owner_image,
         (SELECT COUNT(*) FROM property_images pi WHERE pi.property_id = p.id AND pi.is_deleted = 0) as image_count
         FROM properties p
         LEFT JOIN users u ON p.user_id = u.id
         WHERE $where
         ORDER BY p.created_at DESC
         LIMIT %d OFFSET %d",
        $limit, $offset
    ), ARRAY_A);
    
    // Get features and first image for each property
    foreach ($properties as &$property) {
        $property['features'] = $wpdb->get_col($wpdb->prepare(
            "SELECT feature FROM property_features WHERE property_id = %d AND is_deleted = 0",
            $property['id']
        ));
        
        $property['main_image'] = $property['image_url'] ?: $wpdb->get_var($wpdb->prepare(
            "SELECT image_url FROM property_images WHERE property_id = %d AND is_deleted = 0 ORDER BY id LIMIT 1",
            $property['id']
        ));
    }
    
    return new WP_REST_Response(array(
        'properties' => $properties,
        'total' => (int)$total,
        'page' => $page,
        'total_pages' => ceil($total / $limit)
    ), 200);
}

/**
 * Get single property
 */
function rentabuja_get_property($request) {
    global $wpdb;
    
    $property_id = (int)$request['id'];
    
    $property = $wpdb->get_row($wpdb->prepare(
        "SELECT p.*, u.full_name as owner_name, u.email as owner_email, u.phone as owner_phone, u.profile_image as owner_image
         FROM properties p
         LEFT JOIN users u ON p.user_id = u.id
         WHERE p.id = %d AND p.is_deleted = 0",
        $property_id
    ), ARRAY_A);
    
    if (!$property) {
        return new WP_REST_Response(array('message' => 'Property not found'), 404);
    }
    
    // Get features
    $property['features'] = $wpdb->get_results($wpdb->prepare(
        "SELECT id, feature FROM property_features WHERE property_id = %d AND is_deleted = 0",
        $property_id
    ), ARRAY_A);
    
    // Get images
    $property['images'] = $wpdb->get_col($wpdb->prepare(
        "SELECT image_url FROM property_images WHERE property_id = %d AND is_deleted = 0 ORDER BY id",
        $property_id
    ));
    if ($property['image_url'] && !in_array($property['image_url'], $property['images'])) {
        array_unshift($property['images'], $property['image_url']);
    }
    
    // Get videos
    $property['videos'] = $wpdb->get_col($wpdb->prepare(
        "SELECT video_url FROM property_videos WHERE property_id = %d AND is_deleted = 0",
        $property_id
    ));
    
    return new WP_REST_Response($property, 200);
}

/**
 * Create property
 */
function rentabuja_create_property($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    
    $title = sanitize_text_field($request->get_param('title'));
    $description = sanitize_textarea_field($request->get_param('description'));
    $type = sanitize_text_field($request->get_param('type'));
    $purpose = sanitize_text_field($request->get_param('purpose'));
    $price = (float) $request->get_param('price');
    $state = sanitize_text_field($request->get_param('state'));
    $city = sanitize_text_field($request->get_param('city'));
    $area = sanitize_text_field($request->get_param('area'));
    $address = sanitize_textarea_field($request->get_param('address'));
    $latitude = (float) $request->get_param('latitude');
    $longitude = (float) $request->get_param('longitude');
    $bedrooms = (int) $request->get_param('bedrooms');
    $bathrooms = (int) $request->get_param('bathrooms');
    $toilets = (int) $request->get_param('toilets');
    
    if (!$title || !$type || !$purpose || !$price || !$state) {
        return new WP_REST_Response(array('message' => 'Title, type, purpose, price, and state are required'), 400);
    }
    
    // Handle main image upload/url
    $image_url = sanitize_text_field($request->get_param('image_url'));
    $files = $request->get_file_params();
    if (!empty($files['image'])) {
        $upload_result = rentabuja_handle_file_upload($files['image']);
        if (!is_wp_error($upload_result)) {
            $image_url = $upload_result;
        }
    }

    $data = array(
        'user_id' => $user_id,
        'title' => $title,
        'description' => $description,
        'type' => $type,
        'purpose' => $purpose,
        'price' => $price,
        'state' => $state,
        'city' => $city,
        'area' => $area,
        'address' => $address,
        'image_url' => $image_url,
        'bedrooms' => $bedrooms,
        'bathrooms' => $bathrooms,
        'toilets' => $toilets,
        'latitude' => $latitude ?: null,
        'longitude' => $longitude ?: null,
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('properties', $data);
    $property_id = $wpdb->insert_id;

    if ($image_url) {
        $wpdb->insert('property_images', array(
            'property_id' => $property_id,
            'image_url' => $image_url,
            'created_at' => current_time('mysql'),
            'created_by' => $user_id,
            'updated_at' => current_time('mysql'),
        ));
    }
    
    // Handle features if provided
    $features = $request->get_param('features');
    if (is_array($features)) {
        foreach ($features as $feature) {
            $wpdb->insert('property_features', array(
                'property_id' => $property_id,
                'feature' => sanitize_text_field($feature),
                'created_at' => current_time('mysql'),
                'created_by' => $user_id,
                'updated_at' => current_time('mysql'),
            ));
        }
    }
    
    return new WP_REST_Response(array(
        'message' => 'Property created successfully',
        'property_id' => $property_id
    ), 201);
}

/**
 * Update property
 */
function rentabuja_update_property($request) {
    global $wpdb;
    
    $property_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $property = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM properties WHERE id = %d AND is_deleted = 0",
        $property_id
    ));
    
    if (!$property) {
        return new WP_REST_Response(array('message' => 'Property not found'), 404);
    }
    
    if ($property->user_id != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only update your own properties'), 403);
    }
    
    $update_data = array();
    $fields = array('title', 'description', 'type', 'purpose', 'price', 'state', 'city', 'area', 'address', 'image_url', 'latitude', 'longitude', 'bedrooms', 'bathrooms', 'toilets');
    
    foreach ($fields as $field) {
        $value = $request->get_param($field);
        if ($value !== null) {
            if ($field === 'price') {
                $update_data[$field] = (float)$value;
            } elseif (in_array($field, array('bedrooms', 'bathrooms', 'toilets'))) {
                $update_data[$field] = (int)$value;
            } else {
                $update_data[$field] = sanitize_text_field($value);
            }
        }
    }

    // Handle main image file upload if provided
    $files = $request->get_file_params();
    if (!empty($files['image'])) {
        $upload_result = rentabuja_handle_file_upload($files['image']);
        if (!is_wp_error($upload_result)) {
            $update_data['image_url'] = $upload_result;
            
            // Also insert it into property_images for slide carousel compatibility
            $wpdb->insert('property_images', array(
                'property_id' => $property_id,
                'image_url' => $upload_result,
                'created_at' => current_time('mysql'),
                'created_by' => $user_id,
                'updated_at' => current_time('mysql'),
            ));
        }
    }
    
    if (empty($update_data)) {
        return new WP_REST_Response(array('message' => 'No fields to update'), 400);
    }
    
    $update_data['updated_at'] = current_time('mysql');
    $update_data['updated_by'] = $user_id;
    
    $wpdb->update('properties', $update_data, array('id' => $property_id));
    
    return new WP_REST_Response(array('message' => 'Property updated successfully'), 200);
}

/**
 * Delete property (soft delete)
 */
function rentabuja_delete_property($request) {
    global $wpdb;
    
    $property_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $property = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM properties WHERE id = %d AND is_deleted = 0",
        $property_id
    ));
    
    if (!$property) {
        return new WP_REST_Response(array('message' => 'Property not found'), 404);
    }
    
    if ($property->user_id != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only delete your own properties'), 403);
    }
    
    $wpdb->update('properties', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => $user_id
    ), array('id' => $property_id));
    
    return new WP_REST_Response(array('message' => 'Property deleted successfully'), 200);
}

/**
 * Verify property (admin)
 */
function rentabuja_verify_property($request) {
    global $wpdb;
    
    $property_id = (int)$request['id'];
    $is_verified = (int)$request->get_param('is_verified');
    
    $wpdb->update('properties', array(
        'is_verified' => $is_verified,
        'updated_at' => current_time('mysql'),
        'updated_by' => rentabuja_get_current_user_id()
    ), array('id' => $property_id));
    
    return new WP_REST_Response(array('message' => 'Property verification status updated'), 200);
}

/**
 * Get featured properties
 */
function rentabuja_get_featured_properties($request) {
    global $wpdb;
    
    $limit = (int) $request->get_param('limit') ?: 10;
    
    $properties = $wpdb->get_results($wpdb->prepare(
        "SELECT p.*, u.full_name as owner_name, u.profile_image as owner_image,
         (SELECT image_url FROM property_images WHERE property_id = p.id AND is_deleted = 0 ORDER BY id LIMIT 1) as main_image
         FROM properties p
         LEFT JOIN users u ON p.user_id = u.id
         WHERE p.is_deleted = 0 AND p.is_featured = 1 AND p.is_verified = 1
         ORDER BY p.created_at DESC
         LIMIT %d",
        $limit
    ), ARRAY_A);
    
    return new WP_REST_Response($properties, 200);
}

// ============================================
// PROPERTY FEATURES ENDPOINTS
// ============================================

function rentabuja_get_property_features($request) {
    global $wpdb;
    $property_id = (int)$request['property_id'];
    
    $features = $wpdb->get_results($wpdb->prepare(
        "SELECT id, feature FROM property_features WHERE property_id = %d AND is_deleted = 0",
        $property_id
    ), ARRAY_A);
    
    return new WP_REST_Response($features, 200);
}

function rentabuja_add_property_feature($request) {
    global $wpdb;
    
    $property_id = (int)$request->get_param('property_id');
    $feature = sanitize_text_field($request->get_param('feature'));
    $user_id = rentabuja_get_current_user_id();
    
    // Check ownership
    $property = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM properties WHERE id = %d AND is_deleted = 0",
        $property_id
    ));
    
    if (!$property || ($property->user_id != $user_id && !rentabuja_is_admin())) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    $wpdb->insert('property_features', array(
        'property_id' => $property_id,
        'feature' => $feature,
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    ));
    
    return new WP_REST_Response(array('message' => 'Feature added successfully', 'feature_id' => $wpdb->insert_id), 201);
}

function rentabuja_delete_property_feature($request) {
    global $wpdb;
    
    $feature_id = (int)$request['id'];
    
    $wpdb->update('property_features', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql')
    ), array('id' => $feature_id));
    
    return new WP_REST_Response(array('message' => 'Feature deleted successfully'), 200);
}

// ============================================
// PROPERTY IMAGES ENDPOINTS
// ============================================

function rentabuja_get_property_images($request) {
    global $wpdb;
    $property_id = (int)$request['property_id'];
    
    $images = $wpdb->get_col($wpdb->prepare(
        "SELECT image_url FROM property_images WHERE property_id = %d AND is_deleted = 0 ORDER BY id",
        $property_id
    ));
    
    return new WP_REST_Response($images, 200);
}

function rentabuja_add_property_image($request) {
    global $wpdb;
    
    $property_id = (int)$request->get_param('property_id');
    $user_id = rentabuja_get_current_user_id();
    
    // Check ownership
    $property = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM properties WHERE id = %d AND is_deleted = 0",
        $property_id
    ));
    
    if (!$property || ($property->user_id != $user_id && !rentabuja_is_admin())) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    // Handle file upload
    $files = $request->get_file_params();
    $image_urls = array();
    
    if (isset($files['image'])) {
        $upload_result = rentabuja_handle_file_upload($files['image']);
        if (is_wp_error($upload_result)) {
            return new WP_REST_Response(array('message' => $upload_result->get_error_message()), 400);
        }
        $image_urls[] = $upload_result;
    } elseif (isset($files['images'])) {
        foreach ($files['images']['tmp_name'] as $key => $tmp_name) {
            $file = array(
                'name' => $files['images']['name'][$key],
                'type' => $files['images']['type'][$key],
                'tmp_name' => $tmp_name,
                'error' => $files['images']['error'][$key],
                'size' => $files['images']['size'][$key]
            );
            $upload_result = rentabuja_handle_file_upload($file);
            if (!is_wp_error($upload_result)) {
                $image_urls[] = $upload_result;
            }
        }
    } else {
        // Allow URL input
        $image_url = $request->get_param('image_url');
        if ($image_url) {
            $image_urls[] = $image_url;
        }
    }
    
    $inserted_ids = array();
    foreach ($image_urls as $url) {
        $wpdb->insert('property_images', array(
            'property_id' => $property_id,
            'image_url' => $url,
            'created_at' => current_time('mysql'),
            'created_by' => $user_id,
            'updated_at' => current_time('mysql'),
        ));
        $inserted_ids[] = $wpdb->insert_id;
    }

    // Update the main image_url in properties table if it is currently empty
    if (!empty($image_urls)) {
        $property = $wpdb->get_row($wpdb->prepare(
            "SELECT image_url FROM properties WHERE id = %d AND is_deleted = 0",
            $property_id
        ));
        if ($property && empty($property->image_url)) {
            $wpdb->update(
                'properties',
                array(
                    'image_url' => $image_urls[0],
                    'updated_at' => current_time('mysql')
                ),
                array('id' => $property_id)
            );
        }
    }
    
    return new WP_REST_Response(array(
        'message' => 'Images added successfully',
        'image_ids' => $inserted_ids,
        'image_urls' => $image_urls
    ), 201);
}

function rentabuja_delete_property_image($request) {
    global $wpdb;
    
    $image_id = (int)$request['id'];
    
    // Get the image details to find property_id and image_url before deletion
    $image = $wpdb->get_row($wpdb->prepare(
        "SELECT property_id, image_url FROM property_images WHERE id = %d",
        $image_id
    ));
    
    $wpdb->update('property_images', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql')
    ), array('id' => $image_id));
    
    if ($image) {
        $property_id = $image->property_id;
        $deleted_url = $image->image_url;
        
        // If the deleted image was the main image_url for the property, update it
        $property = $wpdb->get_row($wpdb->prepare(
            "SELECT image_url FROM properties WHERE id = %d AND is_deleted = 0",
            $property_id
        ));
        
        if ($property && $property->image_url === $deleted_url) {
            // Get the first active image remaining for the property
            $next_image = $wpdb->get_row($wpdb->prepare(
                "SELECT image_url FROM property_images WHERE property_id = %d AND is_deleted = 0 ORDER BY id LIMIT 1",
                $property_id
            ));
            
            $wpdb->update(
                'properties',
                array(
                    'image_url' => $next_image ? $next_image->image_url : null,
                    'updated_at' => current_time('mysql')
                ),
                array('id' => $property_id)
            );
        }
    }
    
    return new WP_REST_Response(array('message' => 'Image deleted successfully'), 200);
}

// ============================================
// PROPERTY VIDEOS ENDPOINTS
// ============================================

function rentabuja_get_property_videos($request) {
    global $wpdb;
    $property_id = (int)$request['property_id'];
    
    $videos = $wpdb->get_col($wpdb->prepare(
        "SELECT video_url FROM property_videos WHERE property_id = %d AND is_deleted = 0",
        $property_id
    ));
    
    return new WP_REST_Response($videos, 200);
}

function rentabuja_add_property_video($request) {
    global $wpdb;
    
    $property_id = (int)$request->get_param('property_id');
    $video_url = sanitize_text_field($request->get_param('video_url'));
    $user_id = rentabuja_get_current_user_id();
    
    // Check ownership
    $property = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM properties WHERE id = %d AND is_deleted = 0",
        $property_id
    ));
    
    if (!$property || ($property->user_id != $user_id && !rentabuja_is_admin())) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    if (!$video_url) {
        return new WP_REST_Response(array('message' => 'Video URL is required'), 400);
    }
    
    $wpdb->insert('property_videos', array(
        'property_id' => $property_id,
        'video_url' => $video_url,
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    ));
    
    return new WP_REST_Response(array('message' => 'Video added successfully', 'video_id' => $wpdb->insert_id), 201);
}

function rentabuja_delete_property_video($request) {
    global $wpdb;
    
    $video_id = (int)$request['id'];
    
    $wpdb->update('property_videos', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql')
    ), array('id' => $video_id));
    
    return new WP_REST_Response(array('message' => 'Video deleted successfully'), 200);
}

// ============================================
// SERVICE CATEGORIES ENDPOINTS
// ============================================

function rentabuja_get_service_categories($request) {
    global $wpdb;
    
    $categories = $wpdb->get_results(
        "SELECT id, name, created_at FROM service_categories WHERE is_deleted = 0 ORDER BY name",
        ARRAY_A
    );
    
    return new WP_REST_Response($categories, 200);
}

function rentabuja_get_service_category($request) {
    global $wpdb;
    
    $category_id = (int)$request['id'];
    
    $category = $wpdb->get_row($wpdb->prepare(
        "SELECT id, name, created_at FROM service_categories WHERE id = %d AND is_deleted = 0",
        $category_id
    ), ARRAY_A);
    
    if (!$category) {
        return new WP_REST_Response(array('message' => 'Category not found'), 404);
    }
    
    return new WP_REST_Response($category, 200);
}

function rentabuja_create_service_category($request) {
    global $wpdb;
    
    $name = sanitize_text_field($request->get_param('name'));
    
    if (!$name) {
        return new WP_REST_Response(array('message' => 'Category name is required'), 400);
    }
    
    $wpdb->insert('service_categories', array(
        'name' => $name,
        'created_at' => current_time('mysql'),
        'created_by' => rentabuja_get_current_user_id(),
        'updated_at' => current_time('mysql'),
    ));
    
    return new WP_REST_Response(array(
        'message' => 'Category created successfully',
        'category_id' => $wpdb->insert_id
    ), 201);
}

function rentabuja_update_service_category($request) {
    global $wpdb;
    
    $category_id = (int)$request['id'];
    $name = sanitize_text_field($request->get_param('name'));
    
    if (!$name) {
        return new WP_REST_Response(array('message' => 'Category name is required'), 400);
    }
    
    $wpdb->update('service_categories', array(
        'name' => $name,
        'updated_at' => current_time('mysql'),
        'updated_by' => rentabuja_get_current_user_id()
    ), array('id' => $category_id));
    
    return new WP_REST_Response(array('message' => 'Category updated successfully'), 200);
}

function rentabuja_delete_service_category($request) {
    global $wpdb;
    
    $category_id = (int)$request['id'];
    
    $wpdb->update('service_categories', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => rentabuja_get_current_user_id()
    ), array('id' => $category_id));
    
    return new WP_REST_Response(array('message' => 'Category deleted successfully'), 200);
}

// ============================================
// SERVICES ENDPOINTS
// ============================================

function rentabuja_get_services($request) {
    global $wpdb;
    
    $page = (int) $request->get_param('page') ?: 1;
    $limit = (int) $request->get_param('limit') ?: 20;
    $offset = ($page - 1) * $limit;
    
    $category_id = (int) $request->get_param('category_id');
    $location = sanitize_text_field($request->get_param('location'));
    $search = sanitize_text_field($request->get_param('search'));
    $user_id = (int) $request->get_param('user_id');
    
    $where = "s.is_deleted = 0";
    
    if ($category_id) {
        $where .= $wpdb->prepare(" AND s.category_id = %d", $category_id);
    }
    if ($location) {
        $where .= $wpdb->prepare(" AND s.location LIKE %s", '%' . $wpdb->esc_like($location) . '%');
    }
    if ($search) {
        $where .= $wpdb->prepare(" AND (s.title LIKE %s OR s.description LIKE %s)", 
            '%' . $wpdb->esc_like($search) . '%',
            '%' . $wpdb->esc_like($search) . '%'
        );
    }
    if ($user_id) {
        $where .= $wpdb->prepare(" AND s.user_id = %d", $user_id);
    }
    
    $total = $wpdb->get_var("SELECT COUNT(*) FROM services s WHERE $where");
    
    $services = $wpdb->get_results($wpdb->prepare(
        "SELECT s.*, c.name as category_name, u.full_name as provider_name, u.profile_image as provider_image
         FROM services s
         LEFT JOIN service_categories c ON s.category_id = c.id
         LEFT JOIN users u ON s.user_id = u.id
         WHERE $where
         ORDER BY s.created_at DESC
         LIMIT %d OFFSET %d",
        $limit, $offset
    ), ARRAY_A);
    
    return new WP_REST_Response(array(
        'services' => $services,
        'total' => (int)$total,
        'page' => $page,
        'total_pages' => ceil($total / $limit)
    ), 200);
}

function rentabuja_get_service($request) {
    global $wpdb;
    
    $service_id = (int)$request['id'];
    
    $service = $wpdb->get_row($wpdb->prepare(
        "SELECT s.*, c.name as category_name, u.full_name as provider_name, u.email as provider_email, u.phone as provider_phone, u.profile_image as provider_image
         FROM services s
         LEFT JOIN service_categories c ON s.category_id = c.id
         LEFT JOIN users u ON s.user_id = u.id
         WHERE s.id = %d AND s.is_deleted = 0",
        $service_id
    ), ARRAY_A);
    
    if (!$service) {
        return new WP_REST_Response(array('message' => 'Service not found'), 404);
    }
    
    return new WP_REST_Response($service, 200);
}

function rentabuja_create_service($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    
    $title = sanitize_text_field($request->get_param('title'));
    $description = sanitize_textarea_field($request->get_param('description'));
    $category_id = (int) $request->get_param('category_id');
    $price_range = sanitize_text_field($request->get_param('price_range'));
    $location = sanitize_text_field($request->get_param('location'));
    
    // Handle image upload/url (multiple files support)
    $image_urls = array();
    $files = $request->get_file_params();

    // Log upload data for debugging
    $debug_info = array(
        'files' => $files,
        'raw_files' => $_FILES,
        'request_params' => $request->get_params(),
    );
    file_put_contents(dirname(__FILE__) . '/debug_upload.log', print_r($debug_info, true));
    if (!empty($files['images'])) {
        foreach ($files['images']['tmp_name'] as $key => $tmp_name) {
            $file = array(
                'name' => $files['images']['name'][$key],
                'type' => $files['images']['type'][$key],
                'tmp_name' => $tmp_name,
                'error' => $files['images']['error'][$key],
                'size' => $files['images']['size'][$key]
            );
            $upload_result = rentabuja_handle_file_upload($file);
            if (!is_wp_error($upload_result)) {
                $image_urls[] = $upload_result;
            }
        }
    } elseif (!empty($files['image'])) {
        $upload_result = rentabuja_handle_file_upload($files['image']);
        if (!is_wp_error($upload_result)) {
            $image_urls[] = $upload_result;
        }
    }

    $image_url_param = sanitize_text_field($request->get_param('image_url'));
    if ($image_url_param) {
        $image_urls[] = $image_url_param;
    }
    
    $image_url = implode(',', $image_urls);

    if (!$title || !$category_id || !$price_range) {
        return new WP_REST_Response(array('message' => 'Title, category, and price range are required'), 400);
    }
    
    $data = array(
        'user_id' => $user_id,
        'category_id' => $category_id,
        'title' => $title,
        'description' => $description,
        'price_range' => $price_range,
        'location' => $location,
        'image_url' => $image_url,
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('services', $data);
    
    return new WP_REST_Response(array(
        'message' => 'Service created successfully',
        'service_id' => $wpdb->insert_id
    ), 201);
}

function rentabuja_update_service($request) {
    global $wpdb;
    
    $service_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $service = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM services WHERE id = %d AND is_deleted = 0",
        $service_id
    ));
    
    if (!$service) {
        return new WP_REST_Response(array('message' => 'Service not found'), 404);
    }
    
    if ($service->user_id != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only update your own services'), 403);
    }
    
    $update_data = array();
    $fields = array('title', 'description', 'category_id', 'price_range', 'location', 'image_url');
    
    foreach ($fields as $field) {
        $value = $request->get_param($field);
        if ($value !== null) {
            $update_data[$field] = sanitize_text_field($value);
        }
    }

    // Handle image file upload if provided
    $image_urls = array();
    $files = $request->get_file_params();
    if (!empty($files['images'])) {
        foreach ($files['images']['tmp_name'] as $key => $tmp_name) {
            $file = array(
                'name' => $files['images']['name'][$key],
                'type' => $files['images']['type'][$key],
                'tmp_name' => $tmp_name,
                'error' => $files['images']['error'][$key],
                'size' => $files['images']['size'][$key]
            );
            $upload_result = rentabuja_handle_file_upload($file);
            if (!is_wp_error($upload_result)) {
                $image_urls[] = $upload_result;
            }
        }
        if (!empty($image_urls)) {
            $update_data['image_url'] = implode(',', $image_urls);
        }
    } elseif (!empty($files['image'])) {
        $upload_result = rentabuja_handle_file_upload($files['image']);
        if (!is_wp_error($upload_result)) {
            $update_data['image_url'] = $upload_result;
        }
    }
    
    if (empty($update_data)) {
        return new WP_REST_Response(array('message' => 'No fields to update'), 400);
    }
    
    $update_data['updated_at'] = current_time('mysql');
    $update_data['updated_by'] = $user_id;
    
    $wpdb->update('services', $update_data, array('id' => $service_id));
    
    return new WP_REST_Response(array('message' => 'Service updated successfully'), 200);
}

function rentabuja_delete_service($request) {
    global $wpdb;
    
    $service_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $service = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM services WHERE id = %d AND is_deleted = 0",
        $service_id
    ));
    
    if (!$service) {
        return new WP_REST_Response(array('message' => 'Service not found'), 404);
    }
    
    if ($service->user_id != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only delete your own services'), 403);
    }
    
    $wpdb->update('services', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => $user_id
    ), array('id' => $service_id));
    
    return new WP_REST_Response(array('message' => 'Service deleted successfully'), 200);
}

function rentabuja_verify_service($request) {
    global $wpdb;
    
    $service_id = (int)$request['id'];
    $is_verified = (int)$request->get_param('is_verified');
    
    $wpdb->update('services', array(
        'is_verified' => $is_verified,
        'updated_at' => current_time('mysql'),
        'updated_by' => rentabuja_get_current_user_id()
    ), array('id' => $service_id));
    
    return new WP_REST_Response(array('message' => 'Service verification status updated'), 200);
}

// ============================================
// SERVICE BOOKINGS ENDPOINTS
// ============================================

function rentabuja_get_service_bookings($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $status = sanitize_text_field($request->get_param('status'));
    
    $where = "sb.is_deleted = 0 AND (sb.user_id = $user_id";
    
    if (rentabuja_is_admin()) {
        $where = "sb.is_deleted = 0";
    } else {
        // Also include bookings for services owned by the user
        $where .= " OR s.user_id = $user_id)";
    }
    
    if ($status) {
        $where .= $wpdb->prepare(" AND sb.status = %s", $status);
    }
    
    $bookings = $wpdb->get_results(
        "SELECT sb.*, s.title as service_title, s.price_range, s.user_id as provider_id,
                COALESCE(s.is_deleted, 1) as service_deleted,
                u.full_name as customer_name,
                up.full_name as provider_name, up.profile_image as provider_image
         FROM service_bookings sb
         LEFT JOIN services s ON sb.service_id = s.id
         LEFT JOIN users u ON sb.user_id = u.id
         LEFT JOIN users up ON s.user_id = up.id
         WHERE $where
         ORDER BY sb.created_at DESC",
        ARRAY_A
    );
    
    return new WP_REST_Response($bookings, 200);
}

function rentabuja_get_service_booking($request) {
    global $wpdb;
    
    $booking_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $booking = $wpdb->get_row($wpdb->prepare(
        "SELECT sb.*, s.title as service_title, s.price_range, s.user_id as provider_id,
         COALESCE(s.is_deleted, 1) as service_deleted,
         u.full_name as customer_name, u.email as customer_email, u.phone as customer_phone,
         up.full_name as provider_name, up.profile_image as provider_image
         FROM service_bookings sb
         LEFT JOIN services s ON sb.service_id = s.id
         LEFT JOIN users u ON sb.user_id = u.id
         LEFT JOIN users up ON s.user_id = up.id
         WHERE sb.id = %d AND sb.is_deleted = 0",
        $booking_id
    ), ARRAY_A);
    
    if (!$booking) {
        return new WP_REST_Response(array('message' => 'Booking not found'), 404);
    }
    
    // Check permission
    if ($booking['user_id'] != $user_id && $booking['provider_id'] != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    return new WP_REST_Response($booking, 200);
}

function rentabuja_create_service_booking($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $service_id = (int)$request->get_param('service_id');
    $booking_date = $request->get_param('booking_date');
    $total_amount = (float)$request->get_param('total_amount');
    $commission = (float)$request->get_param('commission') ?: ($total_amount * 0.1); // Default 10% commission
    $status = sanitize_text_field($request->get_param('status')) ?: 'pending';
    
    if (!$service_id || !$booking_date) {
        return new WP_REST_Response(array('message' => 'Service ID and booking date are required'), 400);
    }
    
    // Verify service exists
    $service = $wpdb->get_row($wpdb->prepare(
        "SELECT id, user_id FROM services WHERE id = %d AND is_deleted = 0",
        $service_id
    ));
    
    if (!$service) {
        return new WP_REST_Response(array('message' => 'Service not found'), 404);
    }
    
    if ($service->user_id == $user_id) {
        return new WP_REST_Response(array('message' => 'You cannot book your own service listing'), 400);
    }
    
    $data = array(
        'user_id' => $user_id,
        'service_id' => $service_id,
        'booking_date' => $booking_date,
        'status' => $status,
        'total_amount' => $total_amount,
        'commission' => $commission,
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('service_bookings', $data);
    $booking_id = $wpdb->insert_id;
    
    // Create notification for service provider
    $wpdb->insert('notifications', array(
        'user_id' => $service->user_id,
        'title' => 'New Service Booking',
        'message' => 'You have a new booking request for your service.',
        'type' => 'booking',
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
    ));
    
    return new WP_REST_Response(array(
        'message' => 'Booking created successfully',
        'booking_id' => $booking_id
    ), 201);
}

function rentabuja_update_service_booking($request) {
    global $wpdb;
    
    $booking_id = (int)$request['id'];
    $status = sanitize_text_field($request->get_param('status'));
    $user_id = rentabuja_get_current_user_id();
    
    $booking = $wpdb->get_row($wpdb->prepare(
        "SELECT sb.*, s.user_id as provider_id
         FROM service_bookings sb
         LEFT JOIN services s ON sb.service_id = s.id
         WHERE sb.id = %d AND sb.is_deleted = 0",
        $booking_id
    ), ARRAY_A);
    
    if (!$booking) {
        return new WP_REST_Response(array('message' => 'Booking not found'), 404);
    }
    
    // Only provider or admin can update booking status
    if ($booking['provider_id'] != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'Only the service provider can update booking status'), 403);
    }
    
    $allowed_statuses = array('pending', 'confirmed', 'completed', 'cancelled', 'quote_requested');
    if (!in_array($status, $allowed_statuses)) {
        return new WP_REST_Response(array('message' => 'Invalid status'), 400);
    }
    
    $wpdb->update('service_bookings', array(
        'status' => $status,
        'updated_at' => current_time('mysql'),
        'updated_by' => $user_id
    ), array('id' => $booking_id));
    
    // Notify customer about status change
    $wpdb->insert('notifications', array(
        'user_id' => $booking['user_id'],
        'title' => 'Booking Status Updated',
        'message' => "Your booking status has been updated to $status.",
        'type' => 'booking',
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
    ));
    
    return new WP_REST_Response(array('message' => 'Booking updated successfully'), 200);
}

function rentabuja_cancel_service_booking($request) {
    global $wpdb;
    
    $booking_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    $reason = sanitize_text_field($request->get_param('reason'));
    
    $booking = $wpdb->get_row($wpdb->prepare(
        "SELECT sb.*, s.user_id as provider_id
         FROM service_bookings sb
         LEFT JOIN services s ON sb.service_id = s.id
         WHERE sb.id = %d AND sb.is_deleted = 0",
        $booking_id
    ), ARRAY_A);
    
    if (!$booking) {
        return new WP_REST_Response(array('message' => 'Booking not found'), 404);
    }
    
    // Customer or provider or admin can cancel
    if ($booking['user_id'] != $user_id && $booking['provider_id'] != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    if ($booking['status'] === 'completed') {
        return new WP_REST_Response(array('message' => 'Completed bookings cannot be cancelled'), 400);
    }
    
    $wpdb->update('service_bookings', array(
        'status' => 'cancelled',
        'updated_at' => current_time('mysql'),
        'updated_by' => $user_id
    ), array('id' => $booking_id));
    
    // Notify the other party
    $notify_user_id = ($user_id == $booking['user_id']) ? $booking['provider_id'] : $booking['user_id'];
    $wpdb->insert('notifications', array(
        'user_id' => $notify_user_id,
        'title' => 'Booking Cancelled',
        'message' => "A booking has been cancelled. Reason: " . ($reason ?: 'No reason provided'),
        'type' => 'booking',
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
    ));
    
    return new WP_REST_Response(array('message' => 'Booking cancelled successfully'), 200);
}

// ============================================
// INSPECTION BOOKINGS ENDPOINTS
// ============================================

function rentabuja_get_inspection_bookings($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $status = sanitize_text_field($request->get_param('status'));
    $role = sanitize_text_field($request->get_param('role'));
    
    if ($role === 'owner') {
        $status_where = "";
        if ($status) {
            $status_where = $wpdb->prepare(" AND ib.status = %s", $status);
        }
        $bookings = $wpdb->get_results($wpdb->prepare(
            "SELECT DISTINCT ib.* 
             FROM inspection_bookings ib
             JOIN inspection_properties ip ON ib.id = ip.inspection_id
             JOIN properties p ON ip.property_id = p.id
             WHERE ib.is_deleted = 0 AND ip.is_deleted = 0 AND p.is_deleted = 0 AND p.user_id = %d $status_where
             ORDER BY ib.created_at DESC",
            $user_id
        ), ARRAY_A);
    } else {
        $where = $wpdb->prepare("is_deleted = 0 AND user_id = %d", $user_id);
        if (!rentabuja_is_admin()) {
            $where = $wpdb->prepare("is_deleted = 0 AND user_id = %d", $user_id);
        }
        if ($status) {
            $where .= $wpdb->prepare(" AND status = %s", $status);
        }
        $bookings = $wpdb->get_results(
            "SELECT * FROM inspection_bookings WHERE $where ORDER BY created_at DESC",
            ARRAY_A
        );
    }
    
    // Fetch properties and their scheduled dates for each booking
    foreach ($bookings as &$booking) {
        $booking['properties'] = $wpdb->get_results($wpdb->prepare(
            "SELECT ip.*, p.title, p.address, p.price, p.type, p.user_id as owner_id, COALESCE(p.is_deleted, 1) as property_deleted
             FROM inspection_properties ip
             LEFT JOIN properties p ON ip.property_id = p.id
             WHERE ip.inspection_id = %d AND ip.is_deleted = 0",
            $booking['id']
        ), ARRAY_A);
    }
    
    return new WP_REST_Response($bookings, 200);
}

function rentabuja_get_inspection_booking($request) {
    global $wpdb;
    
    $booking_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $booking = $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM inspection_bookings WHERE id = %d AND is_deleted = 0",
        $booking_id
    ), ARRAY_A);
    
    if (!$booking) {
        return new WP_REST_Response(array('message' => 'Booking not found'), 404);
    }
    
    $is_owner = false;
    $properties_owned = $wpdb->get_col($wpdb->prepare(
        "SELECT p.id FROM inspection_properties ip
         JOIN properties p ON ip.property_id = p.id
         WHERE ip.inspection_id = %d AND p.user_id = %d AND ip.is_deleted = 0 AND p.is_deleted = 0",
        $booking_id, $user_id
    ));
    if (!empty($properties_owned)) {
        $is_owner = true;
    }
    
    if ($booking['user_id'] != $user_id && !$is_owner && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    $booking['properties'] = $wpdb->get_results($wpdb->prepare(
        "SELECT ip.*, p.title, p.address, p.price, p.type, p.user_id as owner_id, COALESCE(p.is_deleted, 1) as property_deleted
         FROM inspection_properties ip
         LEFT JOIN properties p ON ip.property_id = p.id
         WHERE ip.inspection_id = %d AND ip.is_deleted = 0",
        $booking_id
    ), ARRAY_A);
    
    return new WP_REST_Response($booking, 200);
}

function rentabuja_create_inspection_booking($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $property_ids = $request->get_param('property_ids');
    $total_amount = (float)$request->get_param('total_amount');
    
    if (!$property_ids || !is_array($property_ids) || empty($property_ids)) {
        return new WP_REST_Response(array('message' => 'At least one property is required'), 400);
    }
    
    // Check if user owns any of the properties
    foreach ($property_ids as $p_id) {
        $property = $wpdb->get_row($wpdb->prepare(
            "SELECT user_id, title FROM properties WHERE id = %d AND is_deleted = 0",
            (int)$p_id
        ));
        if ($property && $property->user_id == $user_id) {
            return new WP_REST_Response(array(
                'message' => sprintf('You cannot book an inspection for your own property: %s', $property->title)
            ), 400);
        }
    }
    
    $commission = $total_amount * 0.1; // 10% commission
    
    $data = array(
        'user_id' => $user_id,
        'total_properties' => count($property_ids),
        'total_amount' => $total_amount,
        'commission' => $commission,
        'status' => 'pending',
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('inspection_bookings', $data);
    $inspection_id = $wpdb->insert_id;
    
    $property_dates = $request->get_param('property_dates') ?: array();
    
    // Add properties to inspection
    foreach ($property_ids as $property_id) {
        $scheduled_date = isset($property_dates[$property_id]) ? sanitize_text_field($property_dates[$property_id]) : null;
        if (empty($scheduled_date) && isset($property_dates[(string)$property_id])) {
            $scheduled_date = sanitize_text_field($property_dates[(string)$property_id]);
        }
        
        $wpdb->insert('inspection_properties', array(
            'inspection_id' => $inspection_id,
            'property_id' => (int)$property_id,
            'scheduled_date' => $scheduled_date,
            'created_at' => current_time('mysql'),
            'created_by' => $user_id,
            'updated_at' => current_time('mysql'),
        ));
    }
    
    return new WP_REST_Response(array(
        'message' => 'Inspection booking created successfully',
        'inspection_id' => $inspection_id
    ), 201);
}

function rentabuja_update_inspection_booking($request) {
    global $wpdb;
    
    $booking_id = (int)$request['id'];
    $status = sanitize_text_field($request->get_param('status'));
    $user_id = rentabuja_get_current_user_id();
    $property_dates = $request->get_param('property_dates');
    
    $booking = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM inspection_bookings WHERE id = %d AND is_deleted = 0",
        $booking_id
    ), ARRAY_A);
    
    if (!$booking) {
        return new WP_REST_Response(array('message' => 'Booking not found'), 404);
    }
    
    $is_owner = false;
    $properties_owned = $wpdb->get_col($wpdb->prepare(
        "SELECT p.id FROM inspection_properties ip
         JOIN properties p ON ip.property_id = p.id
         WHERE ip.inspection_id = %d AND p.user_id = %d AND ip.is_deleted = 0 AND p.is_deleted = 0",
        $booking_id, $user_id
    ));
    if (!empty($properties_owned)) {
        $is_owner = true;
    }
    
    if ($booking['user_id'] != $user_id && !$is_owner && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    if ($status) {
        $allowed_statuses = array('pending', 'paid', 'confirmed', 'completed', 'cancelled', 'rejected', 'disputed');
        if (!in_array($status, $allowed_statuses)) {
            return new WP_REST_Response(array('message' => 'Invalid status'), 400);
        }
        
        $wpdb->update('inspection_bookings', array(
            'status' => $status,
            'updated_at' => current_time('mysql'),
            'updated_by' => $user_id
        ), array('id' => $booking_id));
    }
    
    if ($property_dates && is_array($property_dates)) {
        foreach ($property_dates as $property_id => $scheduled_date) {
            $wpdb->update('inspection_properties', array(
                'scheduled_date' => sanitize_text_field($scheduled_date),
                'updated_at' => current_time('mysql'),
                'updated_by' => $user_id
            ), array(
                'inspection_id' => $booking_id,
                'property_id' => (int)$property_id
            ));
        }
    }
    
    return new WP_REST_Response(array('message' => 'Inspection booking updated successfully'), 200);
}

function rentabuja_get_inspection_properties($request) {
    global $wpdb;
    
    $inspection_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $booking = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id FROM inspection_bookings WHERE id = %d AND is_deleted = 0",
        $inspection_id
    ), ARRAY_A);
    
    if (!$booking || ($booking['user_id'] != $user_id && !rentabuja_is_admin())) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    $properties = $wpdb->get_results($wpdb->prepare(
        "SELECT p.*, ip.created_at as added_at, ip.scheduled_date
         FROM inspection_properties ip
         LEFT JOIN properties p ON ip.property_id = p.id
         WHERE ip.inspection_id = %d AND ip.is_deleted = 0",
        $inspection_id
    ), ARRAY_A);
    
    return new WP_REST_Response($properties, 200);
}

function rentabuja_add_inspection_property($request) {
    global $wpdb;
    
    $inspection_id = (int)$request->get_param('inspection_id');
    $property_id = (int)$request->get_param('property_id');
    $user_id = rentabuja_get_current_user_id();
    
    $booking = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id, status FROM inspection_bookings WHERE id = %d AND is_deleted = 0",
        $inspection_id
    ), ARRAY_A);
    
    if (!$booking || ($booking['user_id'] != $user_id && !rentabuja_is_admin())) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    if ($booking['status'] !== 'pending') {
        return new WP_REST_Response(array('message' => 'Cannot add properties to confirmed or completed inspections'), 400);
    }
    
    // Check if already added
    $exists = $wpdb->get_var($wpdb->prepare(
        "SELECT id FROM inspection_properties WHERE inspection_id = %d AND property_id = %d AND is_deleted = 0",
        $inspection_id, $property_id
    ));
    
    if ($exists) {
        return new WP_REST_Response(array('message' => 'Property already added to this inspection'), 400);
    }
    
    $wpdb->insert('inspection_properties', array(
        'inspection_id' => $inspection_id,
        'property_id' => $property_id,
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    ));
    
    // Update total properties count
    $total = $wpdb->get_var($wpdb->prepare(
        "SELECT COUNT(*) FROM inspection_properties WHERE inspection_id = %d AND is_deleted = 0",
        $inspection_id
    ));
    $wpdb->update('inspection_bookings', array('total_properties' => $total), array('id' => $inspection_id));
    
    return new WP_REST_Response(array('message' => 'Property added to inspection successfully'), 201);
}

function rentabuja_remove_inspection_property($request) {
    global $wpdb;
    
    $id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $inspection_prop = $wpdb->get_row($wpdb->prepare(
        "SELECT ip.*, ib.user_id, ib.status
         FROM inspection_properties ip
         LEFT JOIN inspection_bookings ib ON ip.inspection_id = ib.id
         WHERE ip.id = %d AND ip.is_deleted = 0",
        $id
    ), ARRAY_A);
    
    if (!$inspection_prop || ($inspection_prop['user_id'] != $user_id && !rentabuja_is_admin())) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    if ($inspection_prop['status'] !== 'pending') {
        return new WP_REST_Response(array('message' => 'Cannot remove properties from confirmed or completed inspections'), 400);
    }
    
    $wpdb->update('inspection_properties', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => $user_id
    ), array('id' => $id));
    
    // Update total properties count
    $total = $wpdb->get_var($wpdb->prepare(
        "SELECT COUNT(*) FROM inspection_properties WHERE inspection_id = %d AND is_deleted = 0",
        $inspection_prop['inspection_id']
    ));
    $wpdb->update('inspection_bookings', array('total_properties' => $total), array('id' => $inspection_prop['inspection_id']));
    
    return new WP_REST_Response(array('message' => 'Property removed from inspection successfully'), 200);
}

// ============================================
// CHAT SYSTEM ENDPOINTS
// ============================================

function rentabuja_get_user_conversations($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    
    $conversations = $wpdb->get_results($wpdb->prepare(
        "SELECT c.*, 
            (SELECT m.message FROM messages m WHERE m.conversation_id = c.id AND m.is_deleted = 0 ORDER BY m.created_at DESC LIMIT 1) as last_message,
            (SELECT m.created_at FROM messages m WHERE m.conversation_id = c.id AND m.is_deleted = 0 ORDER BY m.created_at DESC LIMIT 1) as last_message_time
         FROM conversations c
         INNER JOIN conversation_participants cp ON c.id = cp.conversation_id
         WHERE cp.user_id = %d AND cp.is_deleted = 0 AND c.is_deleted = 0
         ORDER BY last_message_time DESC",
        $user_id
    ), ARRAY_A);
    
    // Get other participant info for each conversation
    foreach ($conversations as &$conversation) {
        $other_participants = $wpdb->get_results($wpdb->prepare(
            "SELECT u.id, u.full_name, u.profile_image
             FROM conversation_participants cp
             LEFT JOIN users u ON cp.user_id = u.id
             WHERE cp.conversation_id = %d AND cp.user_id != %d AND cp.is_deleted = 0",
            $conversation['id'], $user_id
        ), ARRAY_A);
        $conversation['participants'] = $other_participants;
    }
    
    return new WP_REST_Response($conversations, 200);
}

function rentabuja_create_conversation($request) {
    global $wpdb;
    
    $current_user_id = rentabuja_get_current_user_id();
    $participant_ids = $request->get_param('participant_ids');
    
    if (!$participant_ids || !is_array($participant_ids) || empty($participant_ids)) {
        return new WP_REST_Response(array('message' => 'At least one participant is required'), 400);
    }
    
    // Add current user to participants
    $all_participants = array_unique(array_merge($participant_ids, array($current_user_id)));
    
    $wpdb->insert('conversations', array(
        'created_at' => current_time('mysql'),
        'created_by' => $current_user_id,
        'updated_at' => current_time('mysql'),
    ));
    $conversation_id = $wpdb->insert_id;
    
    // Add participants
    foreach ($all_participants as $participant_id) {
        $wpdb->insert('conversation_participants', array(
            'conversation_id' => $conversation_id,
            'user_id' => (int)$participant_id,
            'created_at' => current_time('mysql'),
            'created_by' => $current_user_id,
            'updated_at' => current_time('mysql'),
        ));
    }
    
    return new WP_REST_Response(array(
        'message' => 'Conversation created successfully',
        'conversation_id' => $conversation_id
    ), 201);
}

function rentabuja_get_conversation($request) {
    global $wpdb;
    
    $conversation_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $conversation = $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM conversations WHERE id = %d AND is_deleted = 0",
        $conversation_id
    ), ARRAY_A);
    
    if (!$conversation) {
        return new WP_REST_Response(array('message' => 'Conversation not found'), 404);
    }
    
    // Get all participants
    $conversation['participants'] = $wpdb->get_results($wpdb->prepare(
        "SELECT u.id, u.full_name, u.profile_image, u.email
         FROM conversation_participants cp
         LEFT JOIN users u ON cp.user_id = u.id
         WHERE cp.conversation_id = %d AND cp.is_deleted = 0",
        $conversation_id
    ), ARRAY_A);
    
    return new WP_REST_Response($conversation, 200);
}

function rentabuja_delete_conversation($request) {
    global $wpdb;
    
    $conversation_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    // Soft delete the conversation
    $wpdb->update('conversations', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => $user_id
    ), array('id' => $conversation_id));
    
    // Soft delete the participants
    $wpdb->update('conversation_participants', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => $user_id
    ), array('conversation_id' => $conversation_id));
    
    // Soft delete the messages in this conversation as well
    $wpdb->update('messages', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => $user_id
    ), array('conversation_id' => $conversation_id));
    
    return new WP_REST_Response(array('message' => 'Conversation deleted successfully'), 200);
}

function rentabuja_get_conversation_messages($request) {
    global $wpdb;
    
    $conversation_id = (int)$request['id'];
    $page = (int) $request->get_param('page') ?: 1;
    $limit = (int) $request->get_param('limit') ?: 50;
    $offset = ($page - 1) * $limit;
    
    $messages = $wpdb->get_results($wpdb->prepare(
        "SELECT m.*, u.full_name as sender_name, u.profile_image as sender_image
         FROM messages m
         LEFT JOIN users u ON m.sender_id = u.id
         WHERE m.conversation_id = %d AND m.is_deleted = 0
         ORDER BY m.created_at ASC
         LIMIT %d OFFSET %d",
        $conversation_id, $limit, $offset
    ), ARRAY_A);
    
    return new WP_REST_Response(array(
        'messages' => $messages,
        'page' => $page,
        'limit' => $limit
    ), 200);
}

function rentabuja_send_message($request) {
    global $wpdb;
    
    $sender_id = rentabuja_get_current_user_id();
    $conversation_id = (int)$request->get_param('conversation_id');
    $message = sanitize_textarea_field($request->get_param('message'));
    
    if (!$conversation_id || !$message) {
        return new WP_REST_Response(array('message' => 'Conversation ID and message are required'), 400);
    }
    
    // Verify user is participant
    $is_participant = $wpdb->get_var($wpdb->prepare(
        "SELECT id FROM conversation_participants WHERE conversation_id = %d AND user_id = %d AND is_deleted = 0",
        $conversation_id, $sender_id
    ));
    
    if (!$is_participant) {
        return new WP_REST_Response(array('message' => 'You are not a participant in this conversation'), 403);
    }
    
    $data = array(
        'conversation_id' => $conversation_id,
        'sender_id' => $sender_id,
        'message' => $message,
        'created_at' => current_time('mysql'),
        'created_by' => $sender_id,
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('messages', $data);
    $message_id = $wpdb->insert_id;
    
    // Update conversation updated_at
    $wpdb->update('conversations', array('updated_at' => current_time('mysql')), array('id' => $conversation_id));
    
    // Get other participants for notifications
    $other_participants = $wpdb->get_col($wpdb->prepare(
        "SELECT user_id FROM conversation_participants WHERE conversation_id = %d AND user_id != %d AND is_deleted = 0",
        $conversation_id, $sender_id
    ));
    
    foreach ($other_participants as $recipient_id) {
        $wpdb->insert('notifications', array(
            'user_id' => $recipient_id,
            'title' => 'New Message',
            'message' => 'You have a new message.',
            'type' => 'message',
            'created_at' => current_time('mysql'),
            'created_by' => $sender_id,
        ));
    }
    
    return new WP_REST_Response(array(
        'message' => 'Message sent successfully',
        'message_id' => $message_id
    ), 201);
}

// ============================================
// REVIEWS ENDPOINTS
// ============================================

function rentabuja_get_reviews($request) {
    global $wpdb;
    
    $page = (int) $request->get_param('page') ?: 1;
    $limit = (int) $request->get_param('limit') ?: 20;
    $offset = ($page - 1) * $limit;
    $rating = (int) $request->get_param('rating');
    
    $where = "r.is_deleted = 0";
    if ($rating && $rating >= 1 && $rating <= 5) {
        $where .= $wpdb->prepare(" AND r.rating = %d", $rating);
    }
    
    $total = $wpdb->get_var("SELECT COUNT(*) FROM reviews r WHERE $where");
    
    $reviews = $wpdb->get_results($wpdb->prepare(
        "SELECT r.*, 
            rev.full_name as reviewer_name, rev.profile_image as reviewer_image,
            tar.full_name as target_name
         FROM reviews r
         LEFT JOIN users rev ON r.reviewer_id = rev.id
         LEFT JOIN users tar ON r.target_user_id = tar.id
         WHERE $where
         ORDER BY r.created_at DESC
         LIMIT %d OFFSET %d",
        $limit, $offset
    ), ARRAY_A);
    
    return new WP_REST_Response(array(
        'reviews' => $reviews,
        'total' => (int)$total,
        'page' => $page,
        'total_pages' => ceil($total / $limit)
    ), 200);
}

function rentabuja_get_user_reviews($request) {
    global $wpdb;
    
    $user_id = (int)$request['user_id'];
    
    $reviews = $wpdb->get_results($wpdb->prepare(
        "SELECT r.*, u.full_name as reviewer_name, u.profile_image as reviewer_image
         FROM reviews r
         LEFT JOIN users u ON r.reviewer_id = u.id
         WHERE r.target_user_id = %d AND r.is_deleted = 0
         ORDER BY r.created_at DESC",
        $user_id
    ), ARRAY_A);
    
    $avg_rating = $wpdb->get_var($wpdb->prepare(
        "SELECT AVG(rating) FROM reviews WHERE target_user_id = %d AND is_deleted = 0",
        $user_id
    ));
    
    return new WP_REST_Response(array(
        'reviews' => $reviews,
        'average_rating' => $avg_rating ? round((float)$avg_rating, 1) : 0,
        'total_reviews' => count($reviews)
    ), 200);
}

function rentabuja_create_review($request) {
    global $wpdb;
    
    $reviewer_id = rentabuja_get_current_user_id();
    $target_user_id = (int)$request->get_param('target_user_id');
    $rating = (int)$request->get_param('rating');
    $comment = sanitize_textarea_field($request->get_param('comment'));
    
    if (!$target_user_id || !$rating) {
        return new WP_REST_Response(array('message' => 'Target user ID and rating are required'), 400);
    }
    
    if ($rating < 1 || $rating > 5) {
        return new WP_REST_Response(array('message' => 'Rating must be between 1 and 5'), 400);
    }
    
    if ($reviewer_id == $target_user_id) {
        return new WP_REST_Response(array('message' => 'You cannot review yourself'), 400);
    }
    
    // Check if user has already reviewed this target
    $existing = $wpdb->get_var($wpdb->prepare(
        "SELECT id FROM reviews WHERE reviewer_id = %d AND target_user_id = %d AND is_deleted = 0",
        $reviewer_id, $target_user_id
    ));
    
    if ($existing) {
        return new WP_REST_Response(array('message' => 'You have already reviewed this user'), 400);
    }
    
    $data = array(
        'reviewer_id' => $reviewer_id,
        'target_user_id' => $target_user_id,
        'rating' => $rating,
        'comment' => $comment,
        'created_at' => current_time('mysql'),
        'created_by' => $reviewer_id,
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('reviews', $data);
    $review_id = $wpdb->insert_id;
    
    return new WP_REST_Response(array(
        'message' => 'Review submitted successfully',
        'review_id' => $review_id
    ), 201);
}

function rentabuja_update_review($request) {
    global $wpdb;
    
    $review_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $review = $wpdb->get_row($wpdb->prepare(
        "SELECT reviewer_id FROM reviews WHERE id = %d AND is_deleted = 0",
        $review_id
    ), ARRAY_A);
    
    if (!$review) {
        return new WP_REST_Response(array('message' => 'Review not found'), 404);
    }
    
    if ($review['reviewer_id'] != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only update your own reviews'), 403);
    }
    
    $update_data = array();
    $rating = $request->get_param('rating');
    $comment = $request->get_param('comment');
    
    if ($rating !== null) {
        $rating_val = (int)$rating;
        if ($rating_val < 1 || $rating_val > 5) {
            return new WP_REST_Response(array('message' => 'Rating must be between 1 and 5'), 400);
        }
        $update_data['rating'] = $rating_val;
    }
    if ($comment !== null) {
        $update_data['comment'] = sanitize_textarea_field($comment);
    }
    
    if (empty($update_data)) {
        return new WP_REST_Response(array('message' => 'No fields to update'), 400);
    }
    
    $update_data['updated_at'] = current_time('mysql');
    $update_data['updated_by'] = $user_id;
    
    $wpdb->update('reviews', $update_data, array('id' => $review_id));
    
    return new WP_REST_Response(array('message' => 'Review updated successfully'), 200);
}

function rentabuja_delete_review($request) {
    global $wpdb;
    
    $review_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $review = $wpdb->get_row($wpdb->prepare(
        "SELECT reviewer_id FROM reviews WHERE id = %d AND is_deleted = 0",
        $review_id
    ), ARRAY_A);
    
    if (!$review) {
        return new WP_REST_Response(array('message' => 'Review not found'), 404);
    }
    
    if ($review['reviewer_id'] != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only delete your own reviews'), 403);
    }
    
    $wpdb->update('reviews', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => $user_id
    ), array('id' => $review_id));
    
    return new WP_REST_Response(array('message' => 'Review deleted successfully'), 200);
}

// ============================================
// NOTIFICATIONS ENDPOINTS
// ============================================

function rentabuja_get_notifications($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $page = (int) $request->get_param('page') ?: 1;
    $limit = (int) $request->get_param('limit') ?: 20;
    $offset = ($page - 1) * $limit;
    $unread_only = (int) $request->get_param('unread_only');
    
    $where = $wpdb->prepare("user_id = %d AND is_deleted = 0", $user_id);
    if ($unread_only) {
        $where .= " AND is_read = 0";
    }
    
    $total = $wpdb->get_var("SELECT COUNT(*) FROM notifications WHERE $where");
    
    $notifications = $wpdb->get_results($wpdb->prepare(
        "SELECT id, title, message, type, is_read, created_at 
         FROM notifications 
         WHERE $where 
         ORDER BY created_at DESC 
         LIMIT %d OFFSET %d",
        $limit, $offset
    ), ARRAY_A);
    
    return new WP_REST_Response(array(
        'notifications' => $notifications,
        'total' => (int)$total,
        'unread_count' => (int)$wpdb->get_var($wpdb->prepare(
            "SELECT COUNT(*) FROM notifications WHERE user_id = %d AND is_read = 0 AND is_deleted = 0",
            $user_id
        )),
        'page' => $page,
        'total_pages' => ceil($total / $limit)
    ), 200);
}

function rentabuja_mark_notification_read($request) {
    global $wpdb;
    
    $notification_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $wpdb->update('notifications', array(
        'is_read' => 1,
        'updated_at' => current_time('mysql')
    ), array('id' => $notification_id, 'user_id' => $user_id));
    
    return new WP_REST_Response(array('message' => 'Notification marked as read'), 200);
}

function rentabuja_mark_all_notifications_read($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    
    $wpdb->update('notifications', array(
        'is_read' => 1,
        'updated_at' => current_time('mysql')
    ), array('user_id' => $user_id, 'is_read' => 0));
    
    return new WP_REST_Response(array('message' => 'All notifications marked as read'), 200);
}

function rentabuja_create_notification($request) {
    global $wpdb;
    
    $user_id = (int)$request->get_param('user_id');
    $title = sanitize_text_field($request->get_param('title'));
    $message = sanitize_textarea_field($request->get_param('message'));
    $type = sanitize_text_field($request->get_param('type'));
    
    if (!$user_id || !$title) {
        return new WP_REST_Response(array('message' => 'User ID and title are required'), 400);
    }
    
    $wpdb->insert('notifications', array(
        'user_id' => $user_id,
        'title' => $title,
        'message' => $message,
        'type' => $type ?: 'general',
        'created_at' => current_time('mysql'),
        'created_by' => rentabuja_get_current_user_id(),
        'updated_at' => current_time('mysql'),
    ));
    
    return new WP_REST_Response(array('message' => 'Notification created successfully'), 201);
}

// ============================================
// SAVED SEARCHES ENDPOINTS
// ============================================

function rentabuja_get_saved_searches($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    
    $searches = $wpdb->get_results($wpdb->prepare(
        "SELECT s.id, s.location, s.min_price, s.max_price, s.property_type, s.property_id, s.service_id, s.created_at,
                p.title as property_title, p.price as property_price, p.address as property_address, p.city as property_city, p.area as property_area,
                p.image_url as property_image, p.type as property_raw_type, p.purpose as property_purpose,
                p.bedrooms as property_bedrooms, p.bathrooms as property_bathrooms, p.toilets as property_toilets, p.is_featured as property_is_featured,
                u.full_name as property_owner_name, u.profile_image as property_owner_image,
                sv.title as service_title, sv.price_range as service_price_range, sv.location as service_location, sv.image_url as service_image,
                c.name as service_category_name, us.full_name as service_provider_name, us.profile_image as service_provider_image
         FROM saved_searches s
         LEFT JOIN properties p ON s.property_id = p.id AND p.is_deleted = 0
         LEFT JOIN users u ON p.user_id = u.id AND u.is_deleted = 0
         LEFT JOIN services sv ON s.service_id = sv.id AND sv.is_deleted = 0
         LEFT JOIN service_categories c ON sv.category_id = c.id AND c.is_deleted = 0
         LEFT JOIN users us ON sv.user_id = us.id AND us.is_deleted = 0
         WHERE s.user_id = %d AND s.is_deleted = 0 
         ORDER BY s.created_at DESC",
        $user_id
    ), ARRAY_A);
    
    return new WP_REST_Response($searches, 200);
}

function rentabuja_save_search($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $property_id = $request->get_param('property_id') !== null ? (int)$request->get_param('property_id') : null;
    $service_id = $request->get_param('service_id') !== null ? (int)$request->get_param('service_id') : null;
    $location = sanitize_text_field($request->get_param('location'));
    $min_price = $request->get_param('min_price') !== null ? (float)$request->get_param('min_price') : null;
    $max_price = $request->get_param('max_price') !== null ? (float)$request->get_param('max_price') : null;
    $property_type = sanitize_text_field($request->get_param('property_type'));
    
    if (!$location && !$property_type && !$property_id && !$service_id) {
        return new WP_REST_Response(array('message' => 'At least one search criterion, property ID or service ID is required'), 400);
    }
    
    $data = array(
        'user_id' => $user_id,
        'property_id' => $property_id,
        'service_id' => $service_id,
        'location' => $location,
        'min_price' => $min_price,
        'max_price' => $max_price,
        'property_type' => $property_type,
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('saved_searches', $data);
    
    return new WP_REST_Response(array(
        'message' => 'Search saved successfully',
        'search_id' => $wpdb->insert_id
    ), 201);
}

function rentabuja_delete_saved_search($request) {
    global $wpdb;
    
    $search_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $wpdb->update('saved_searches', array(
        'is_deleted' => 1,
        'deleted_at' => current_time('mysql'),
        'deleted_by' => $user_id
    ), array('id' => $search_id, 'user_id' => $user_id));
    
    return new WP_REST_Response(array('message' => 'Saved search deleted successfully'), 200);
}

// ============================================
// WALLET & PAYMENTS ENDPOINTS
// ============================================

function rentabuja_get_wallet($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    
    $wallet = $wpdb->get_row($wpdb->prepare(
        "SELECT id, user_id, balance, created_at, updated_at 
         FROM wallets 
         WHERE user_id = %d AND is_deleted = 0",
        $user_id
    ), ARRAY_A);
    
    if (!$wallet) {
        // Create wallet if it doesn't exist
        $wpdb->insert('wallets', array(
            'user_id' => $user_id,
            'balance' => 0,
            'created_at' => current_time('mysql'),
            'updated_at' => current_time('mysql'),
        ));
        $wallet = array(
            'user_id' => $user_id,
            'balance' => 0,
            'created_at' => current_time('mysql'),
            'updated_at' => current_time('mysql'),
        );
    }
    
    return new WP_REST_Response($wallet, 200);
}

function rentabuja_fund_wallet($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $amount = (float)$request->get_param('amount');
    $payment_reference = sanitize_text_field($request->get_param('payment_reference'));
    
    if ($amount <= 0) {
        return new WP_REST_Response(array('message' => 'Amount must be greater than 0'), 400);
    }
    
    // Start transaction
    $wpdb->query('START TRANSACTION');
    
    // Get or create wallet
    $wallet = $wpdb->get_row($wpdb->prepare(
        "SELECT id, balance FROM wallets WHERE user_id = %d AND is_deleted = 0 FOR UPDATE",
        $user_id
    ), ARRAY_A);
    
    if (!$wallet) {
        $wpdb->insert('wallets', array(
            'user_id' => $user_id,
            'balance' => 0,
            'created_at' => current_time('mysql'),
            'updated_at' => current_time('mysql'),
        ));
        $wallet_id = $wpdb->insert_id;
        $new_balance = $amount;
    } else {
        $wallet_id = $wallet['id'];
        $new_balance = $wallet['balance'] + $amount;
    }
    
    // Update wallet balance
    $wpdb->update('wallets', array(
        'balance' => $new_balance,
        'updated_at' => current_time('mysql')
    ), array('id' => $wallet_id));
    
    // Record transaction
    $wpdb->insert('transactions', array(
        'wallet_id' => $wallet_id,
        'amount' => $amount,
        'type' => 'credit',
        'description' => 'Wallet funding via ' . ($payment_reference ?: 'manual'),
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    ));
    
    // Record payment if reference provided
    if ($payment_reference) {
        $wpdb->insert('payments', array(
            'user_id' => $user_id,
            'amount' => $amount,
            'type' => 'wallet_funding',
            'status' => 'completed',
            'reference' => $payment_reference,
            'created_at' => current_time('mysql'),
            'created_by' => $user_id,
            'updated_at' => current_time('mysql'),
        ));
    }
    
    $wpdb->query('COMMIT');
    
    return new WP_REST_Response(array(
        'message' => 'Wallet funded successfully',
        'new_balance' => $new_balance
    ), 200);
}

function rentabuja_get_transactions($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $page = (int) $request->get_param('page') ?: 1;
    $limit = (int) $request->get_param('limit') ?: 20;
    $offset = ($page - 1) * $limit;
    $type = sanitize_text_field($request->get_param('type'));
    
    $wallet = $wpdb->get_row($wpdb->prepare(
        "SELECT id FROM wallets WHERE user_id = %d AND is_deleted = 0",
        $user_id
    ), ARRAY_A);
    
    if (!$wallet) {
        return new WP_REST_Response(array('transactions' => array(), 'total' => 0), 200);
    }
    
    $where = $wpdb->prepare("wallet_id = %d AND is_deleted = 0", $wallet['id']);
    if ($type && in_array($type, array('credit', 'debit'))) {
        $where .= $wpdb->prepare(" AND type = %s", $type);
    }
    
    $total = $wpdb->get_var("SELECT COUNT(*) FROM transactions WHERE $where");
    
    $transactions = $wpdb->get_results($wpdb->prepare(
        "SELECT id, amount, type, description, created_at 
         FROM transactions 
         WHERE $where 
         ORDER BY created_at DESC 
         LIMIT %d OFFSET %d",
        $limit, $offset
    ), ARRAY_A);
    
    return new WP_REST_Response(array(
        'transactions' => $transactions,
        'total' => (int)$total,
        'page' => $page,
        'total_pages' => ceil($total / $limit)
    ), 200);
}

function rentabuja_get_payments($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $page = (int) $request->get_param('page') ?: 1;
    $limit = (int) $request->get_param('limit') ?: 20;
    $offset = ($page - 1) * $limit;
    
    $total = $wpdb->get_var($wpdb->prepare(
        "SELECT COUNT(*) FROM payments WHERE user_id = %d AND is_deleted = 0",
        $user_id
    ));
    
    $payments = $wpdb->get_results($wpdb->prepare(
        "SELECT id, amount, type, status, reference, created_at 
         FROM payments 
         WHERE user_id = %d AND is_deleted = 0 
         ORDER BY created_at DESC 
         LIMIT %d OFFSET %d",
        $user_id, $limit, $offset
    ), ARRAY_A);
    
    return new WP_REST_Response(array(
        'payments' => $payments,
        'total' => (int)$total,
        'page' => $page,
        'total_pages' => ceil($total / $limit)
    ), 200);
}

function rentabuja_create_payment($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $amount = (float)$request->get_param('amount');
    $type = sanitize_text_field($request->get_param('type'));
    $reference = sanitize_text_field($request->get_param('reference'));
    
    if ($amount <= 0) {
        return new WP_REST_Response(array('message' => 'Amount must be greater than 0'), 400);
    }
    
    if (!$type) {
        return new WP_REST_Response(array('message' => 'Payment type is required'), 400);
    }
    
    $data = array(
        'user_id' => $user_id,
        'amount' => $amount,
        'type' => $type,
        'status' => 'pending',
        'reference' => $reference ?: uniqid('PAY_'),
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    );
    
    $wpdb->insert('payments', $data);
    
    return new WP_REST_Response(array(
        'message' => 'Payment record created',
        'payment_id' => $wpdb->insert_id,
        'reference' => $data['reference']
    ), 201);
}

function rentabuja_verify_payment($request) {
    global $wpdb;
    
    $reference = $request['reference'];
    $status = sanitize_text_field($request->get_param('status'));
    
    // In production, you would call your payment gateway API here
    // For now, just update the status manually
    
    $wpdb->update('payments', array(
        'status' => $status ?: 'completed',
        'updated_at' => current_time('mysql')
    ), array('reference' => $reference));
    
    // If payment is completed, fund the wallet
    if ($status === 'completed') {
        $payment = $wpdb->get_row($wpdb->prepare(
            "SELECT user_id, amount FROM payments WHERE reference = %s",
            $reference
        ), ARRAY_A);
        
        if ($payment) {
            $wallet = $wpdb->get_row($wpdb->prepare(
                "SELECT id, balance FROM wallets WHERE user_id = %d AND is_deleted = 0",
                $payment['user_id']
            ), ARRAY_A);
            
            if ($wallet) {
                $new_balance = $wallet['balance'] + $payment['amount'];
                $wpdb->update('wallets', array('balance' => $new_balance), array('id' => $wallet['id']));
                
                $wpdb->insert('transactions', array(
                    'wallet_id' => $wallet['id'],
                    'amount' => $payment['amount'],
                    'type' => 'credit',
                    'description' => 'Payment completed: ' . $reference,
                    'created_at' => current_time('mysql'),
                ));
            }
        }
    }
    
    return new WP_REST_Response(array('message' => 'Payment verified'), 200);
}

function rentabuja_get_withdrawals($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $status = sanitize_text_field($request->get_param('status'));
    
    $where = $wpdb->prepare("user_id = %d AND is_deleted = 0", $user_id);
    if ($status) {
        $where .= $wpdb->prepare(" AND status = %s", $status);
    }
    
    $withdrawals = $wpdb->get_results(
        "SELECT id, amount, status, created_at, updated_at FROM withdrawals WHERE $where ORDER BY created_at DESC",
        ARRAY_A
    );
    
    return new WP_REST_Response($withdrawals, 200);
}

function rentabuja_request_withdrawal($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $amount = (float)$request->get_param('amount');
    $bank_account_id = (int)$request->get_param('bank_account_id');
    
    if ($amount <= 0) {
        return new WP_REST_Response(array('message' => 'Amount must be greater than 0'), 400);
    }
    
    // Check wallet balance
    $wallet = $wpdb->get_row($wpdb->prepare(
        "SELECT id, balance FROM wallets WHERE user_id = %d AND is_deleted = 0",
        $user_id
    ), ARRAY_A);
    
    if (!$wallet || $wallet['balance'] < $amount) {
        return new WP_REST_Response(array('message' => 'Insufficient balance'), 400);
    }
    
    // Check bank account
    $bank_account = $wpdb->get_row($wpdb->prepare(
        "SELECT id FROM user_bank_accounts WHERE id = %d AND user_id = %d AND is_deleted = 0",
        $bank_account_id, $user_id
    ));
    
    if (!$bank_account && $bank_account_id) {
        return new WP_REST_Response(array('message' => 'Bank account not found'), 404);
    }
    
    // Start transaction
    $wpdb->query('START TRANSACTION');
    
    // Deduct from wallet
    $new_balance = $wallet['balance'] - $amount;
    $wpdb->update('wallets', array('balance' => $new_balance), array('id' => $wallet['id']));
    
    // Record transaction (debit)
    $wpdb->insert('transactions', array(
        'wallet_id' => $wallet['id'],
        'amount' => $amount,
        'type' => 'debit',
        'description' => 'Withdrawal request',
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    ));
    
    // Create withdrawal request
    $wpdb->insert('withdrawals', array(
        'user_id' => $user_id,
        'amount' => $amount,
        'status' => 'pending',
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    ));
    
    $wpdb->query('COMMIT');
    
    return new WP_REST_Response(array(
        'message' => 'Withdrawal request submitted successfully',
        'withdrawal_id' => $wpdb->insert_id
    ), 201);
}

function rentabuja_process_withdrawal($request) {
    global $wpdb;
    
    $withdrawal_id = (int)$request['id'];
    $status = sanitize_text_field($request->get_param('status'));
    $admin_notes = sanitize_text_field($request->get_param('admin_notes'));
    
    if (!in_array($status, array('approved', 'rejected'))) {
        return new WP_REST_Response(array('message' => 'Status must be approved or rejected'), 400);
    }
    
    $withdrawal = $wpdb->get_row($wpdb->prepare(
        "SELECT * FROM withdrawals WHERE id = %d AND is_deleted = 0",
        $withdrawal_id
    ), ARRAY_A);
    
    if (!$withdrawal) {
        return new WP_REST_Response(array('message' => 'Withdrawal not found'), 404);
    }
    
    if ($withdrawal['status'] !== 'pending') {
        return new WP_REST_Response(array('message' => 'Withdrawal already processed'), 400);
    }
    
    $wpdb->update('withdrawals', array(
        'status' => $status,
        'updated_at' => current_time('mysql'),
        'updated_by' => rentabuja_get_current_user_id()
    ), array('id' => $withdrawal_id));
    
    // If rejected, refund the wallet
    if ($status === 'rejected') {
        $wallet = $wpdb->get_row($wpdb->prepare(
            "SELECT id, balance FROM wallets WHERE user_id = %d AND is_deleted = 0",
            $withdrawal['user_id']
        ), ARRAY_A);
        
        if ($wallet) {
            $new_balance = $wallet['balance'] + $withdrawal['amount'];
            $wpdb->update('wallets', array('balance' => $new_balance), array('id' => $wallet['id']));
            
            $wpdb->insert('transactions', array(
                'wallet_id' => $wallet['id'],
                'amount' => $withdrawal['amount'],
                'type' => 'credit',
                'description' => 'Withdrawal rejected: ' . $admin_notes,
                'created_at' => current_time('mysql'),
            ));
        }
    }
    
    // Notify user
    $wpdb->insert('notifications', array(
        'user_id' => $withdrawal['user_id'],
        'title' => 'Withdrawal ' . ucfirst($status),
        'message' => "Your withdrawal of ₦" . number_format($withdrawal['amount'], 2) . " has been " . $status . ".",
        'type' => 'withdrawal',
        'created_at' => current_time('mysql'),
        'created_by' => rentabuja_get_current_user_id(),
    ));
    
    return new WP_REST_Response(array('message' => 'Withdrawal ' . $status . ' successfully'), 200);
}

// ============================================
// BOOSTS & SUBSCRIPTIONS ENDPOINTS
// ============================================

function rentabuja_get_listing_boosts($request) {
    global $wpdb;
    
    if (!rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'Admin access required'), 403);
    }
    
    $boosts = $wpdb->get_results(
        "SELECT lb.*, p.title as property_title, p.user_id as owner_id
         FROM listing_boosts lb
         LEFT JOIN properties p ON lb.property_id = p.id
         WHERE lb.is_deleted = 0
         ORDER BY lb.created_at DESC",
        ARRAY_A
    );
    
    return new WP_REST_Response($boosts, 200);
}

function rentabuja_boost_listing($request) {
    global $wpdb;
    
    $property_id = (int)$request['property_id'];
    $type = sanitize_text_field($request->get_param('type')) ?: 'featured';
    $duration_days = (int)$request->get_param('duration_days') ?: 7;
    $user_id = rentabuja_get_current_user_id();
    
    // Verify ownership
    $property = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id, is_featured FROM properties WHERE id = %d AND is_deleted = 0",
        $property_id
    ), ARRAY_A);
    
    if (!$property) {
        return new WP_REST_Response(array('message' => 'Property not found'), 404);
    }
    
    if ($property['user_id'] != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'You can only boost your own properties'), 403);
    }
    
    $start_date = current_time('mysql');
    $end_date = date('Y-m-d H:i:s', strtotime("+$duration_days days"));
    
    // Check if already boosted
    $existing = $wpdb->get_var($wpdb->prepare(
        "SELECT id FROM listing_boosts WHERE property_id = %d AND end_date > NOW() AND is_deleted = 0",
        $property_id
    ));
    
    if ($existing) {
        return new WP_REST_Response(array('message' => 'Property is already boosted'), 400);
    }
    
    $wpdb->insert('listing_boosts', array(
        'property_id' => $property_id,
        'type' => $type,
        'start_date' => $start_date,
        'end_date' => $end_date,
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    ));
    
    // Mark property as featured if type is featured
    if ($type === 'featured') {
        $wpdb->update('properties', array('is_featured' => 1), array('id' => $property_id));
    }
    
    return new WP_REST_Response(array(
        'message' => 'Property boosted successfully',
        'end_date' => $end_date
    ), 201);
}

function rentabuja_get_subscriptions($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $status = sanitize_text_field($request->get_param('status'));
    
    $where = $wpdb->prepare("user_id = %d AND is_deleted = 0", $user_id);
    if ($status) {
        $where .= $wpdb->prepare(" AND status = %s", $status);
    }
    
    $subscriptions = $wpdb->get_results(
        "SELECT id, plan, price, start_date, end_date, status, created_at 
         FROM subscriptions 
         WHERE $where 
         ORDER BY created_at DESC",
        ARRAY_A
    );
    
    return new WP_REST_Response($subscriptions, 200);
}

function rentabuja_create_subscription($request) {
    global $wpdb;
    
    $user_id = rentabuja_get_current_user_id();
    $plan = sanitize_text_field($request->get_param('plan'));
    $price = (float)$request->get_param('price');
    $duration_months = (int)$request->get_param('duration_months') ?: 1;
    
    if (!$plan || $price <= 0) {
        return new WP_REST_Response(array('message' => 'Plan and price are required'), 400);
    }
    
    // Check wallet balance
    $wallet = $wpdb->get_row($wpdb->prepare(
        "SELECT id, balance FROM wallets WHERE user_id = %d AND is_deleted = 0",
        $user_id
    ), ARRAY_A);
    
    if (!$wallet || $wallet['balance'] < $price) {
        return new WP_REST_Response(array('message' => 'Insufficient wallet balance'), 400);
    }
    
    // Start transaction
    $wpdb->query('START TRANSACTION');
    
    // Deduct from wallet
    $new_balance = $wallet['balance'] - $price;
    $wpdb->update('wallets', array('balance' => $new_balance), array('id' => $wallet['id']));
    
    // Record transaction
    $wpdb->insert('transactions', array(
        'wallet_id' => $wallet['id'],
        'amount' => $price,
        'type' => 'debit',
        'description' => "Subscription: $plan",
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    ));
    
    // Create subscription
    $start_date = current_time('mysql');
    $end_date = date('Y-m-d H:i:s', strtotime("+$duration_months months"));
    
    $wpdb->insert('subscriptions', array(
        'user_id' => $user_id,
        'plan' => $plan,
        'price' => $price,
        'start_date' => $start_date,
        'end_date' => $end_date,
        'status' => 'active',
        'created_at' => current_time('mysql'),
        'created_by' => $user_id,
        'updated_at' => current_time('mysql'),
    ));
    
    $wpdb->query('COMMIT');
    
    return new WP_REST_Response(array(
        'message' => 'Subscription created successfully',
        'subscription_id' => $wpdb->insert_id,
        'end_date' => $end_date
    ), 201);
}

function rentabuja_cancel_subscription($request) {
    global $wpdb;
    
    $subscription_id = (int)$request['id'];
    $user_id = rentabuja_get_current_user_id();
    
    $subscription = $wpdb->get_row($wpdb->prepare(
        "SELECT user_id, status FROM subscriptions WHERE id = %d AND is_deleted = 0",
        $subscription_id
    ), ARRAY_A);
    
    if (!$subscription) {
        return new WP_REST_Response(array('message' => 'Subscription not found'), 404);
    }
    
    if ($subscription['user_id'] != $user_id && !rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'Permission denied'), 403);
    }
    
    if ($subscription['status'] !== 'active') {
        return new WP_REST_Response(array('message' => 'Subscription is not active'), 400);
    }
    
    $wpdb->update('subscriptions', array(
        'status' => 'cancelled',
        'updated_at' => current_time('mysql'),
        'updated_by' => $user_id
    ), array('id' => $subscription_id));
    
    return new WP_REST_Response(array('message' => 'Subscription cancelled successfully'), 200);
}

// ============================================
// ADMIN DASHBOARD STATS
// ============================================

function rentabuja_get_admin_stats($request) {
    global $wpdb;
    
    if (!rentabuja_is_admin()) {
        return new WP_REST_Response(array('message' => 'Admin access required'), 403);
    }
    
    // User stats
    $total_users = $wpdb->get_var("SELECT COUNT(*) FROM users WHERE is_deleted = 0");
    $verified_users = $wpdb->get_var("SELECT COUNT(*) FROM users WHERE is_verified = 1 AND is_deleted = 0");
    $agents = $wpdb->get_var("SELECT COUNT(*) FROM users WHERE role = 'agent' AND is_deleted = 0");
    
    // Property stats
    $total_properties = $wpdb->get_var("SELECT COUNT(*) FROM properties WHERE is_deleted = 0");
    $verified_properties = $wpdb->get_var("SELECT COUNT(*) FROM properties WHERE is_verified = 1 AND is_deleted = 0");
    $featured_properties = $wpdb->get_var("SELECT COUNT(*) FROM properties WHERE is_featured = 1 AND is_deleted = 0");
    $properties_for_rent = $wpdb->get_var("SELECT COUNT(*) FROM properties WHERE purpose = 'rent' AND is_deleted = 0");
    $properties_for_sale = $wpdb->get_var("SELECT COUNT(*) FROM properties WHERE purpose = 'sale' AND is_deleted = 0");
    
    // Service stats
    $total_services = $wpdb->get_var("SELECT COUNT(*) FROM services WHERE is_deleted = 0");
    $verified_services = $wpdb->get_var("SELECT COUNT(*) FROM services WHERE is_verified = 1 AND is_deleted = 0");
    
    // Booking stats
    $total_service_bookings = $wpdb->get_var("SELECT COUNT(*) FROM service_bookings WHERE is_deleted = 0");
    $pending_service_bookings = $wpdb->get_var("SELECT COUNT(*) FROM service_bookings WHERE status = 'pending' AND is_deleted = 0");
    $completed_service_bookings = $wpdb->get_var("SELECT COUNT(*) FROM service_bookings WHERE status = 'completed' AND is_deleted = 0");
    
    $total_inspections = $wpdb->get_var("SELECT COUNT(*) FROM inspection_bookings WHERE is_deleted = 0");
    $pending_inspections = $wpdb->get_var("SELECT COUNT(*) FROM inspection_bookings WHERE status = 'pending' AND is_deleted = 0");
    
    // Financial stats
    $total_commission = $wpdb->get_var("SELECT SUM(commission) FROM service_bookings WHERE status = 'completed' AND is_deleted = 0");
    $total_commission += $wpdb->get_var("SELECT SUM(commission) FROM inspection_bookings WHERE status = 'completed' AND is_deleted = 0");
    
    $total_wallet_balance = $wpdb->get_var("SELECT SUM(balance) FROM wallets WHERE is_deleted = 0");
    $pending_withdrawals = $wpdb->get_var("SELECT SUM(amount) FROM withdrawals WHERE status = 'pending' AND is_deleted = 0");
    
    // Recent activity
    $recent_users = $wpdb->get_results(
        "SELECT id, full_name, email, role, created_at 
         FROM users WHERE is_deleted = 0 
         ORDER BY created_at DESC LIMIT 5",
        ARRAY_A
    );
    
    $recent_properties = $wpdb->get_results(
        "SELECT p.id, p.title, p.price, p.purpose, u.full_name as owner, p.created_at 
         FROM properties p
         LEFT JOIN users u ON p.user_id = u.id
         WHERE p.is_deleted = 0 
         ORDER BY p.created_at DESC LIMIT 5",
        ARRAY_A
    );
    
    $recent_bookings = $wpdb->get_results(
        "SELECT sb.id, sb.status, sb.total_amount, s.title as service_name, u.full_name as customer, sb.created_at 
         FROM service_bookings sb
         LEFT JOIN services s ON sb.service_id = s.id
         LEFT JOIN users u ON sb.user_id = u.id
         WHERE sb.is_deleted = 0 
         ORDER BY sb.created_at DESC LIMIT 5",
        ARRAY_A
    );
    
    return new WP_REST_Response(array(
        'users' => array(
            'total' => (int)$total_users,
            'verified' => (int)$verified_users,
            'agents' => (int)$agents,
        ),
        'properties' => array(
            'total' => (int)$total_properties,
            'verified' => (int)$verified_properties,
            'featured' => (int)$featured_properties,
            'for_rent' => (int)$properties_for_rent,
            'for_sale' => (int)$properties_for_sale,
        ),
        'services' => array(
            'total' => (int)$total_services,
            'verified' => (int)$verified_services,
        ),
        'bookings' => array(
            'service_total' => (int)$total_service_bookings,
            'service_pending' => (int)$pending_service_bookings,
            'service_completed' => (int)$completed_service_bookings,
            'inspection_total' => (int)$total_inspections,
            'inspection_pending' => (int)$pending_inspections,
        ),
        'financial' => array(
            'total_commission' => (float)$total_commission,
            'total_wallet_balance' => (float)$total_wallet_balance,
            'pending_withdrawals' => (float)$pending_withdrawals,
        ),
        'recent_activity' => array(
            'users' => $recent_users,
            'properties' => $recent_properties,
            'bookings' => $recent_bookings,
        )
    ), 200);
}