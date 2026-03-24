from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timezone
import os
import uuid
import shutil

from database import Base, engine, get_db
from models import User, Post, Attachment, Like, Adoption, BoardPost

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI使おう君アプリケーション")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


# === Schemas ===

class LoginRequest(BaseModel):
    name: str
    email: str

class UserResponse(BaseModel):
    id: int
    name: str
    email: str

class PostCreateRequest(BaseModel):
    title: str
    ai_tools: str
    description: str
    how_to_setup: str
    youtube_url: Optional[str] = None

class AttachmentResponse(BaseModel):
    id: int
    filename: str
    filepath: str

class PostResponse(BaseModel):
    id: int
    title: str
    ai_tools: str
    description: str
    how_to_setup: str
    youtube_url: Optional[str]
    created_at: str
    author: UserResponse
    attachments: list[AttachmentResponse]
    like_count: int
    adoption_count: int
    liked_by_me: bool
    adopted_by_me: bool

class MyPageResponse(BaseModel):
    user: UserResponse
    posts: list[dict]
    total_likes: int
    total_adoptions: int


# === Auth ===

@app.post("/api/auth/login", response_model=UserResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if user:
        if user.name != req.name:
            user.name = req.name
            db.commit()
            db.refresh(user)
        return user
    user = User(name=req.name, email=req.email)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# === Posts ===

@app.get("/api/posts")
def list_posts(user_id: Optional[int] = None, current_user_id: Optional[int] = None, search: Optional[str] = None, sort: Optional[str] = "new", db: Session = Depends(get_db)):
    query = db.query(Post)
    if user_id:
        query = query.filter(Post.user_id == user_id)
    if search:
        keywords = search.strip().split()
        for kw in keywords:
            pattern = f"%{kw}%"
            query = query.filter(
                (Post.title.ilike(pattern)) |
                (Post.description.ilike(pattern)) |
                (Post.ai_tools.ilike(pattern))
            )
    posts = query.all()
    result = []
    for post in posts:
        like_count = db.query(func.count(Like.id)).filter(Like.post_id == post.id).scalar()
        adoption_count = db.query(func.count(Adoption.id)).filter(Adoption.post_id == post.id).scalar()
        liked_by_me = False
        adopted_by_me = False
        if current_user_id:
            liked_by_me = db.query(Like).filter(Like.post_id == post.id, Like.user_id == current_user_id).first() is not None
            adopted_by_me = db.query(Adoption).filter(Adoption.post_id == post.id, Adoption.user_id == current_user_id).first() is not None
        result.append({
            "id": post.id,
            "title": post.title,
            "ai_tools": post.ai_tools,
            "description": post.description,
            "how_to_setup": post.how_to_setup,
            "youtube_url": post.youtube_url,
            "created_at": post.created_at.isoformat(),
            "author": {"id": post.author.id, "name": post.author.name, "email": post.author.email},
            "attachments": [{"id": a.id, "filename": a.filename, "filepath": a.filepath} for a in post.attachments],
            "like_count": like_count,
            "adoption_count": adoption_count,
            "liked_by_me": liked_by_me,
            "adopted_by_me": adopted_by_me,
        })
    if sort == "likes":
        result.sort(key=lambda x: x["like_count"], reverse=True)
    elif sort == "adoptions":
        result.sort(key=lambda x: x["adoption_count"], reverse=True)
    else:
        result.sort(key=lambda x: x["created_at"], reverse=True)
    return result


@app.get("/api/posts/{post_id}")
def get_post(post_id: int, current_user_id: Optional[int] = None, db: Session = Depends(get_db)):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="投稿が見つかりません")
    like_count = db.query(func.count(Like.id)).filter(Like.post_id == post.id).scalar()
    adoption_count = db.query(func.count(Adoption.id)).filter(Adoption.post_id == post.id).scalar()
    liked_by_me = False
    adopted_by_me = False
    if current_user_id:
        liked_by_me = db.query(Like).filter(Like.post_id == post.id, Like.user_id == current_user_id).first() is not None
        adopted_by_me = db.query(Adoption).filter(Adoption.post_id == post.id, Adoption.user_id == current_user_id).first() is not None
    return {
        "id": post.id,
        "title": post.title,
        "ai_tools": post.ai_tools,
        "description": post.description,
        "how_to_setup": post.how_to_setup,
        "youtube_url": post.youtube_url,
        "created_at": post.created_at.isoformat(),
        "author": {"id": post.author.id, "name": post.author.name, "email": post.author.email},
        "attachments": [{"id": a.id, "filename": a.filename, "filepath": a.filepath} for a in post.attachments],
        "like_count": like_count,
        "adoption_count": adoption_count,
        "liked_by_me": liked_by_me,
        "adopted_by_me": adopted_by_me,
    }


@app.post("/api/posts")
def create_post(
    title: str = Form(...),
    ai_tools: str = Form(...),
    description: str = Form(...),
    how_to_setup: str = Form(...),
    youtube_url: Optional[str] = Form(None),
    user_id: int = Form(...),
    files: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="ユーザーが見つかりません")

    post = Post(
        user_id=user_id,
        title=title,
        ai_tools=ai_tools,
        description=description,
        how_to_setup=how_to_setup,
        youtube_url=youtube_url if youtube_url else None,
    )
    db.add(post)
    db.commit()
    db.refresh(post)

    for file in files:
        ext = os.path.splitext(file.filename)[1]
        unique_name = f"{uuid.uuid4()}{ext}"
        file_path = os.path.join(UPLOAD_DIR, unique_name)
        with open(file_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        attachment = Attachment(
            post_id=post.id,
            filename=file.filename,
            filepath=f"/uploads/{unique_name}",
        )
        db.add(attachment)

    db.commit()
    db.refresh(post)
    return {"id": post.id, "message": "投稿しました"}


# === Edit Post ===

@app.put("/api/posts/{post_id}")
def update_post(
    post_id: int,
    title: str = Form(...),
    ai_tools: str = Form(...),
    description: str = Form(...),
    how_to_setup: str = Form(...),
    youtube_url: Optional[str] = Form(None),
    user_id: int = Form(...),
    remove_attachment_ids: Optional[str] = Form(None),
    files: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="投稿が見つかりません")
    if post.user_id != user_id:
        raise HTTPException(status_code=403, detail="自分の投稿のみ編集できます")

    post.title = title
    post.ai_tools = ai_tools
    post.description = description
    post.how_to_setup = how_to_setup
    post.youtube_url = youtube_url if youtube_url else None

    if remove_attachment_ids:
        for aid_str in remove_attachment_ids.split(","):
            aid = int(aid_str.strip())
            att = db.query(Attachment).filter(Attachment.id == aid, Attachment.post_id == post_id).first()
            if att:
                filepath = os.path.join(os.path.dirname(__file__), att.filepath.lstrip("/"))
                if os.path.exists(filepath):
                    os.remove(filepath)
                db.delete(att)

    for file in files:
        ext = os.path.splitext(file.filename)[1]
        unique_name = f"{uuid.uuid4()}{ext}"
        file_path = os.path.join(UPLOAD_DIR, unique_name)
        with open(file_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        attachment = Attachment(
            post_id=post.id,
            filename=file.filename,
            filepath=f"/uploads/{unique_name}",
        )
        db.add(attachment)

    db.commit()
    db.refresh(post)
    return {"id": post.id, "message": "更新しました"}


# === Delete Post ===

@app.delete("/api/posts/{post_id}")
def delete_post(post_id: int, user_id: int, db: Session = Depends(get_db)):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="投稿が見つかりません")
    if post.user_id != user_id:
        raise HTTPException(status_code=403, detail="自分の投稿のみ削除できます")
    for att in post.attachments:
        filepath = os.path.join(os.path.dirname(__file__), att.filepath.lstrip("/"))
        if os.path.exists(filepath):
            os.remove(filepath)
    db.delete(post)
    db.commit()
    return {"message": "削除しました"}


# === Like ===

@app.post("/api/posts/{post_id}/like")
def toggle_like(post_id: int, user_id: int, db: Session = Depends(get_db)):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="投稿が見つかりません")
    existing = db.query(Like).filter(Like.post_id == post_id, Like.user_id == user_id).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"liked": False}
    like = Like(post_id=post_id, user_id=user_id)
    db.add(like)
    db.commit()
    return {"liked": True}


# === Adoption ===

@app.post("/api/posts/{post_id}/adopt")
def toggle_adoption(post_id: int, user_id: int, db: Session = Depends(get_db)):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="投稿が見つかりません")
    if post.user_id == user_id:
        raise HTTPException(status_code=400, detail="自分の投稿には導入できません")
    existing = db.query(Adoption).filter(Adoption.post_id == post_id, Adoption.user_id == user_id).first()
    if existing:
        db.delete(existing)
        db.commit()
        return {"adopted": False}
    adoption = Adoption(post_id=post_id, user_id=user_id)
    db.add(adoption)
    db.commit()
    return {"adopted": True}


# === MyPage ===

@app.get("/api/mypage/{user_id}")
def get_mypage(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="ユーザーが見つかりません")

    posts = db.query(Post).filter(Post.user_id == user_id).order_by(Post.created_at.desc()).all()
    total_likes = 0
    total_adoptions = 0
    post_list = []
    for post in posts:
        like_count = db.query(func.count(Like.id)).filter(Like.post_id == post.id).scalar()
        adoption_count = db.query(func.count(Adoption.id)).filter(Adoption.post_id == post.id).scalar()
        adopters = db.query(User).join(Adoption).filter(Adoption.post_id == post.id).all()
        total_likes += like_count
        total_adoptions += adoption_count
        post_list.append({
            "id": post.id,
            "title": post.title,
            "ai_tools": post.ai_tools,
            "like_count": like_count,
            "adoption_count": adoption_count,
            "adopters": [{"id": a.id, "name": a.name} for a in adopters],
            "created_at": post.created_at.isoformat(),
        })

    return {
        "user": {"id": user.id, "name": user.name, "email": user.email},
        "posts": post_list,
        "total_likes": total_likes,
        "total_adoptions": total_adoptions,
    }


# === Board (匿名掲示板) ===

@app.get("/api/board")
def list_board(db: Session = Depends(get_db)):
    from datetime import timedelta
    cutoff = datetime.now(timezone.utc) - timedelta(days=7)
    db.query(BoardPost).filter(BoardPost.created_at < cutoff).delete()
    db.commit()
    posts = db.query(BoardPost).order_by(BoardPost.created_at.desc()).all()
    return [
        {"id": p.id, "content": p.content, "created_at": p.created_at.isoformat()}
        for p in posts
    ]

@app.post("/api/board")
def create_board_post(data: dict, db: Session = Depends(get_db)):
    content = data.get("content", "").strip()
    if not content:
        raise HTTPException(status_code=400, detail="内容を入力してください")
    if len(content) > 500:
        raise HTTPException(status_code=400, detail="500文字以内で入力してください")
    post = BoardPost(content=content)
    db.add(post)
    db.commit()
    db.refresh(post)
    return {"id": post.id, "content": post.content, "created_at": post.created_at.isoformat()}


# === Serve Frontend (production) ===

FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.isdir(FRONTEND_DIR):
    from fastapi.responses import FileResponse

    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIR, "assets")), name="frontend-assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        file_path = os.path.join(FRONTEND_DIR, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
