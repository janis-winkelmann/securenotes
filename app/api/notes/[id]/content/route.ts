import { NextResponse } from "next/server";
import { supabase } from "@/lib/server/supabase";

export async function GET(
  request: Request,
  context: any
): Promise<Response> {
  try {
    const params = await Promise.resolve(context.params);
    const { id } = params;
    
    const cookie = request.headers.get('cookie')
    const accountMatch = cookie?.match(/accountNumber=([^;]+)/)
    const accountNumber = accountMatch?.[1]
    
    if (!accountNumber) {
      return new NextResponse('Unauthorized', { status: 401 })
    }

    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('account_number', accountNumber)
      .single()

    if (userError || !user) {
      console.error('Error fetching user:', userError)
      return new NextResponse('Unauthorized', { status: 401 })
    }

    const { data: note, error } = await supabase
      .from('notes')
      .select('encrypted_content')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error) {
      console.error('Error fetching note content:', error)
      return new NextResponse('Error fetching note content', { status: 500 })
    }

    if (!note) {
      return new NextResponse('Note not found', { status: 404 })
    }

    return NextResponse.json({ encrypted_content: note.encrypted_content })
  } catch (error) {
    console.error('Error in note content route:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}