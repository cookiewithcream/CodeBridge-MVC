USE codebridge_qna;
SHOW TABLES;
SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users
UNION ALL SELECT 'questions', COUNT(*) FROM questions
UNION ALL SELECT 'answers', COUNT(*) FROM answers
UNION ALL SELECT 'tags', COUNT(*) FROM tags
UNION ALL SELECT 'question_tags', COUNT(*) FROM question_tags
UNION ALL SELECT 'question_votes', COUNT(*) FROM question_votes
UNION ALL SELECT 'bookmarks', COUNT(*) FROM bookmarks
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications;
