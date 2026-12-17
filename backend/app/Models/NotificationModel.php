<?php
declare(strict_types=1);
namespace CodeBridge\Models;
use PDO;
final class NotificationModel
{
    public function __construct(private PDO $db) {}
    public function all(int $userId): array {
        $s=$this->db->prepare('SELECT n.*,u.full_name actor_name,q.title question_title FROM notifications n LEFT JOIN users u ON u.id=n.actor_id LEFT JOIN questions q ON q.id=n.question_id WHERE n.user_id=? ORDER BY n.created_at DESC LIMIT 100');
        $s->execute([$userId]);return $s->fetchAll();
    }
    public function mark(int $userId,?int $id): void {
        if($id===null){$s=$this->db->prepare('UPDATE notifications SET is_read=1 WHERE user_id=?');$s->execute([$userId]);}
        else{$s=$this->db->prepare('UPDATE notifications SET is_read=1 WHERE user_id=? AND id=?');$s->execute([$userId,$id]);}
    }
}
