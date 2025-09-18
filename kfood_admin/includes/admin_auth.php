<?php
// Set secure session parameters
ini_set('session.cookie_httponly', 1);
ini_set('session.use_only_cookies', 1);
ini_set('session.cookie_secure', 1);
session_start();

// Function to validate admin session
function validateAdminSession() {
    // Check if user is logged in
    if (!isset($_SESSION['user_id']) || !isset($_SESSION['role_id'])) {
        header('Location: ../k_food_customer/login.php');
        exit();
    }

    // Check if user has admin role (role_id = 2)
    if ($_SESSION['role_id'] != 2) {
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

// Function to get admin details
function getAdminDetails($conn) {
    if (!isset($_SESSION['user_id'])) return null;
    
    $stmt = $conn->prepare("SELECT username, first_name, last_name FROM users WHERE user_id = ? AND role_id = 2");
    $stmt->bind_param("i", $_SESSION['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    $admin = $result->fetch_assoc();
    $stmt->close();
    
    return $admin;
}
?>