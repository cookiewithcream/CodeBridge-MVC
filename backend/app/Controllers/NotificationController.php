<?php
declare(strict_types=1);
namespace CodeBridge\Controllers;
use CodeBridge\Core\Controller;
use CodeBridge\Core\Response;
use CodeBridge\Models\NotificationModel;
final class NotificationController extends Controller
{
    private NotificationModel $model;
    public function __construct(){ $this->model=new NotificationModel(\db()); }
    public function handle(): void {
        $uid=$this->userId();
        if($_SERVER['REQUEST_METHOD']==='GET'){$rows=$this->model->all($uid);$unread=count(array_filter($rows,fn($r)=>(int)$r['is_read']===0));Response::json(['status'=>'success','notifications'=>$rows,'unread_count'=>$unread]);}
        $this->method(['POST']);$d=$this->input();
        if(!empty($d['mark_all_read'])){$this->model->mark($uid,null);Response::json(['status'=>'success','message'=>'All notifications marked as read.','unread_count'=>0]);}
        $id=filter_var($d['notification_id']??null,FILTER_VALIDATE_INT);if(!$id||$id<1)Response::json(['status'=>'error','message'=>'Invalid notification ID.'],422);
        $this->model->mark($uid,(int)$id);Response::json(['status'=>'success','message'=>'Notification marked as read.']);
    }
}
