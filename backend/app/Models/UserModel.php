<?php
declare(strict_types=1);
namespace CodeBridge\Models;
use PDO;
final class UserModel
{
    public function __construct(private PDO $db) {}
    public function findByEmail(string $email): ?array {
        $s=$this->db->prepare('SELECT id,full_name,email,password,role,is_verified FROM users WHERE email=? LIMIT 1');
        $s->execute([$email]); return $s->fetch() ?: null;
    }
    public function create(string $name,string $email,string $hash): int {
        $s=$this->db->prepare('INSERT INTO users(full_name,email,password) VALUES(?,?,?)');
        $s->execute([$name,$email,$hash]); return (int)$this->db->lastInsertId();
    }
    public function findPublic(int $id): ?array {
        $s=$this->db->prepare('SELECT id,full_name,email,role,bio,profile_image,created_at FROM users WHERE id=?');
        $s->execute([$id]); return $s->fetch() ?: null;
    }
    public function updateProfile(int $id,string $name,string $bio): void {
        $s=$this->db->prepare('UPDATE users SET full_name=?,bio=? WHERE id=?'); $s->execute([$name,$bio,$id]);
    }
    public function members(): array {
        return $this->db->query('SELECT id,full_name,bio,profile_image,created_at FROM users ORDER BY created_at DESC LIMIT 100')->fetchAll();
    }
}
