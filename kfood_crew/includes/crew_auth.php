<?php
// Set secure session parameters
ini_set('session.cookie_httponly', 1);
ini_set('session.use_only_cookies', 1);
ini_set('session.cookie_secure', 1);
session_start();

// Function to validate crew session
function validateCrewSession() {
    // Check if user is logged in
    if (!isset($_SESSION['user_id']) || !isset($_SESSION['role_id'])) {
        header('Location: ../k_food_customer/login.php');
        exit();
    }

    // Check if user has crew role (role_id = 3)
    if ($_SESSION['role_id'] != 3) {
        header('Location: ../k_food_customer/unauthorized.php');
        exit();
    }

    // Check session timeout (30 minutes)
    $timeout = 1800; // 30 minutes in seconds
    if (isset($_SESSION['last_activity']) && (time() - $_SESSION['last_activity'] > $timeout)) {
        // Session has expired
        session_unset();
        session_destroy();
        header('Location: ../k_food_customer/login.php?error=session_expired');
        exit();
    }

    // Update last activity time stamp
    $_SESSION['last_activity'] = time();
}