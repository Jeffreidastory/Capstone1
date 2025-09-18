<?php
require_once '../includes/config.php';
require_once '../includes/auth.php';

header('Content-Type: application/json');

// Ensure only crew members can access this endpoint
if (!isCrewMember()) {
    http_response_code(403);
    echo json_encode([
        'success' => false,
        'message' => 'Access denied'
    ]);
    exit;
}

// Get JSON input
$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['order_id']) || !isset($data['status'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Missing required parameters'
    ]);
    exit;
}

try {
    // Start transaction
    $conn->begin_transaction();

    // Update order status
    $stmt = $conn->prepare("
        UPDATE orders 
        SET 
            status = ?,
            updated_at = NOW()
        WHERE order_id = ?
    ");
    
    $stmt->bind_param("si", $data['status'], $data['order_id']);
    $stmt->execute();

    if ($stmt->affected_rows === 0) {
        throw new Exception('Order not found or no changes made');
    }

    // Log the status change
    $stmt = $conn->prepare("
        INSERT INTO order_status_history (
            order_id,
            status,
            changed_by,
            changed_at
        ) VALUES (?, ?, ?, NOW())
    ");
    
    $crewId = $_SESSION['user_id'];
    $stmt->bind_param("isi", $data['order_id'], $data['status'], $crewId);
    $stmt->execute();

    // If status is 'completed', update any relevant statistics or triggers
    if ($data['status'] === 'completed') {
        // Update completion time
        $stmt = $conn->prepare("
            UPDATE orders 
            SET 
                completed_at = NOW(),
                completed_by = ?
            WHERE order_id = ?
        ");
        
        $stmt->bind_param("ii", $crewId, $data['order_id']);
        $stmt->execute();
    }

    // Commit transaction
    $conn->commit();

    echo json_encode([
        'success' => true,
        'message' => 'Order status updated successfully'
    ]);

} catch (Exception $e) {
    // Rollback on error
    if ($conn->inTransaction()) {
        $conn->rollback();
    }

    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error updating order status: ' . $e->getMessage()
    ]);
}