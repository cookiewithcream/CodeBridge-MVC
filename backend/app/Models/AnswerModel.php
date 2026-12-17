<?php
declare(strict_types=1);
namespace CodeBridge\Models;
use PDO;
final class AnswerModel
{
    public function __construct(private PDO $db) {}
    public function all(int $questionId): array {
        $s=$this->db->prepare('SELECT a.id,a.question_id,a.user_id,a.body,a.created_at,u.full_name FROM answers a JOIN users u ON u.id=a.user_id WHERE a.question_id=? ORDER BY a.created_at ASC');
        $s->execute([$questionId]);return $s->fetchAll();
    }
    public function create(int $questionId,int $userId,string $body): int {
        $s=$this->db->prepare('INSERT INTO answers(question_id,user_id,body) VALUES(?,?,?)');
        $s->execute([$questionId,$userId,$body]);return (int)$this->db->lastInsertId();
    }
}
