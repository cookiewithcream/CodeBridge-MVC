<?php
declare(strict_types=1);
namespace CodeBridge\Models;
use PDO;
final class CommunityModel
{
    public function __construct(private PDO $db) {}
    public function tags(): array {
        return $this->db->query('SELECT t.id,t.name,COUNT(qt.question_id) questions_count,COUNT(qt.question_id) count FROM tags t LEFT JOIN question_tags qt ON qt.tag_id=t.id GROUP BY t.id,t.name ORDER BY questions_count DESC,t.name')->fetchAll();
    }
    public function stats(): array {
        return ['users'=>(int)$this->db->query('SELECT COUNT(*) FROM users')->fetchColumn(),'questions'=>(int)$this->db->query('SELECT COUNT(*) FROM questions')->fetchColumn(),'answers'=>(int)$this->db->query('SELECT COUNT(*) FROM answers')->fetchColumn()];
    }
}
