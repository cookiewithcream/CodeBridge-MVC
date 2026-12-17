<?php
declare(strict_types=1);
namespace CodeBridge\Controllers;
use CodeBridge\Core\Controller;
use CodeBridge\Core\Response;
use CodeBridge\Models\CommunityModel;
use CodeBridge\Models\UserModel;
final class CommunityController extends Controller
{
    private CommunityModel $community;
    public function __construct(){ $this->community=new CommunityModel(\db()); }
    public function tags(): void { $this->method(['GET']);$rows=$this->community->tags();Response::json(['status'=>'success','tags'=>$rows,'data'=>$rows]); }
    public function stats(): void { $this->method(['GET']);Response::json(['status'=>'success','stats'=>$this->community->stats(),'data'=>$this->community->stats()]); }
    public function members(): void { $this->method(['GET']);$rows=(new UserModel(\db()))->members();Response::json(['status'=>'success','members'=>$rows,'users'=>$rows,'data'=>$rows]); }
}
