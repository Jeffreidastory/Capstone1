
<?php
require_once 'includes/crew_auth.php';
require_once '../k_food_customer/config.php';

// Validate crew session
validateCrewSession();

// Get crew member details
$stmt = $conn->prepare("SELECT username, first_name, last_name FROM users WHERE user_id = ? AND role_id = 3");
$stmt->bind_param("i", $_SESSION['user_id']);
$stmt->execute();
$result = $stmt->get_result();
$crew = $result->fetch_assoc();
$stmt->close();

$pageTitle = "Crew Dashboard";
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $pageTitle; ?> | K-Food Delight</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="css/crew-dashboard.css">
    <link rel="stylesheet" href="css/notifications.css">
    <link rel="shortcut icon" href="../logo-tab-icon.ico" type="image/x-icon" />
</head>
<body>
    <div class="dashboard-container">
        <!-- Sidebar -->
        <aside class="sidebar">
            <div class="sidebar-header">
                <img src="../resources/images/logo.png" alt="K-Food Delight Logo" class="sidebar-logo">
                <h2>Crew Dashboard</h2>
                <p class="crew-name">Welcome, <?php echo htmlspecialchars($crew['first_name'] . ' ' . $crew['last_name']); ?></p>
            </div>
            
            <nav>
                <ul class="nav-menu">
                    <li class="nav-item">
                        <a href="#" class="nav-link active" data-view="orders">
                            <i class="fas fa-clipboard-list"></i>
                            Orders
                        </a>
                    </li>
                    <li class="nav-item">
                        <a href="#" class="nav-link" data-view="preparation">
                            <i class="fas fa-utensils"></i>
                            Preparation
                        </a>
                    </li>
                    <li class="nav-item">
                        <a href="#" class="nav-link" data-view="completed">
                            <i class="fas fa-check-circle"></i>
                            Completed
                        </a>
                    </li>
                    <li class="nav-item">
                        <a href="logout.php" class="nav-link">
                            <i class="fas fa-sign-out-alt"></i>
                            Logout
                        </a>
                    </li>
                </ul>
            </nav>
        </aside>

        <!-- Main Content -->
        <main class="main-content">
            <!-- Status Filters -->
            <div class="status-filters">
                <button class="filter-btn active" data-status="all">All Orders</button>
                <button class="filter-btn" data-status="pending">Pending</button>
                <button class="filter-btn" data-status="preparing">Preparing</button>
                <button class="filter-btn" data-status="ready">Ready</button>
                <button class="filter-btn" data-status="delivered">Delivered</button>
            </div>

            <!-- Orders Grid -->
            <div class="orders-grid" id="ordersContainer">
                <!-- Orders will be loaded here dynamically -->
                <div class="empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <h3>No orders yet</h3>
                    <p>New orders will appear here</p>
                </div>
            </div>
        </main>
    </div>

    <!-- Order Details Modal Template -->
    <div class="modal" id="orderModal">
        <div class="modal-content">
            <!-- Modal content will be loaded dynamically -->
        </div>
    </div>

    <!-- Scripts -->
    <script src="js/notifications.js"></script>
    <script src="js/crew-dashboard.js"></script>
</body>
</html>
