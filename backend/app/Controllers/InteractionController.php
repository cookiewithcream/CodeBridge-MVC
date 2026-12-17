<?php
declare(strict_types=1);
namespace CodeBridge\Controllers;
use CodeBridge\Core\Controller;
use CodeBridge\Core\Response;
use CodeBridge\Models\InteractionModel;
final class InteractionController extends Controller
{
    private InteractionModel $model;
    public function __construct(){ $this->model=new InteractionModel(\db()); }
    public function vote(): void {
        $this->method(['POST']);$d=$this->input();$qid=filter_var($d['question_id']??null,FILTER_VALIDATE_INT);$v=filter_var($d['vote_value']??$d['value']??null,FILTER_VALIDATE_INT);
        if(!$qid||!in_array($v,[1,-1],true))Response::json(['status'=>'error','message'=>'Invalid question or vote value.'],422);
        $q=\db()->prepare('SELECT id,user_id FROM questions WHERE id=?');$q->execute([$qid]);$question=$q->fetch();if(!$question)Response::json(['status'=>'error','message'=>'Question not found.'],404);
        $uid=$this->userId();$result=$this->model->toggleVote((int)$qid,$uid,(int)$v);
        Response::json(['status'=>'success']+$result);
    }
    public function bookmarks(): void {
        $uid=$this->userId();
        if($_SERVER['REQUEST_METHOD']==='GET'){$rows=$this->model->bookmarks($uid);Response::json(['status'=>'success','bookmarks'=>$rows,'data'=>$rows]);}
        $this->method(['POST']);$d=$this->input();$qid=filter_var($d['question_id']??null,FILTER_VALIDATE_INT);
        if(!$qid||$qid<1)Response::json(['status'=>'error','message'=>'Invalid question ID.'],422);
        $q=\db()->prepare('SELECT id FROM questions WHERE id=?');$q->execute([$qid]);if(!$q->fetchColumn())Response::json(['status'=>'error','message'=>'Question not found.'],404);
        $saved=$this->model->toggleBookmark((int)$qid,$uid);Response::json(['status'=>'success','bookmarked'=>$saved,'message'=>$saved?'Question bookmarked.':'Bookmark removed.']);
    }
}
