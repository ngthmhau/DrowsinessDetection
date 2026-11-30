from bson import ObjectId


class UserRepository:
    def __init__(self, collection):
        self.collection = collection

    async def find_by_email(self, email: str):
        return await self.collection.find_one({"email": email})

    async def find_by_id(self, user_id: str):
        if not ObjectId.is_valid(user_id):
            return None
        return await self.collection.find_one({"_id": ObjectId(user_id)})

    async def create(self, user: dict):
        result = await self.collection.insert_one(user)
        return await self.collection.find_one({"_id": result.inserted_id})
